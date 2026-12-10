import { existsSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { END_MARKER, START_MARKER } from '../agents.js';
import { UserError } from '../errors.js';
import { listFiles, readText, sha256 } from '../files.js';
import { readFragments } from '../fragments.js';
import { kitCommand } from '../paths.js';
import { loadProjectConfig } from '../project-config.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Validate the AI guidance of a project. Errors fail the command; warnings fail it only with --strict.
 * Returns { problems, files, pending, notes, failed }.
 */
export function check(flags = {}, { log = console.log, today = new Date() } = {}) {
  const root = resolve(flags.dir ?? process.cwd());
  if (!existsSync(join(root, 'docs', 'ai'))) {
    throw new UserError(`No docs/ai folder in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const { config, manifest, notes } = loadProjectConfig(root);
  const limits = config.check ?? {};
  const problems = [];
  const add = (level, rule, file, message, line) => problems.push({ level, rule, file, line, message });

  const docs = guidanceFiles(root);
  const pending = [];

  for (const file of docs) {
    const text = readText(join(root, file));
    checkSize(root, file, limits, add);
    checkLinks(root, file, text, limits, add);
    const pendingCount = (text.match(/^> Pending:/gm) ?? []).length;
    if (pendingCount) pending.push({ file, count: pendingCount });
    if (isDomainGuide(file)) checkDomain(file, text, limits, today, add);
  }

  checkFragments(root, add);
  const kit = typeof config.kit?.command === 'string' && config.kit.command.trim() ? config.kit.command.trim() : kitCommand();
  checkManaged(root, manifest, kit, add);

  const errors = problems.filter((problem) => problem.level === 'error').length;
  const warnings = problems.length - errors;
  const failed = errors > 0 || (Boolean(flags.strict) && warnings > 0);

  if (flags.json) {
    log(JSON.stringify({ root, files: docs.length, errors, warnings, failed, problems, pending, notes }, null, 2));
  } else {
    report({ docs, problems, pending, notes, errors, warnings, failed, strict: Boolean(flags.strict), kit }, log);
  }
  return { problems, files: docs, pending, notes, failed };
}

/** AGENTS.md, CLAUDE.md, and every Markdown file under docs/ai except local notes. */
function guidanceFiles(root) {
  const files = listFiles(join(root, 'docs', 'ai'))
    .filter((file) => file.endsWith('.md') && !file.startsWith('local/'))
    .map((file) => `docs/ai/${file}`);
  for (const top of ['CLAUDE.md', 'AGENTS.md']) {
    if (existsSync(join(root, top))) files.unshift(top);
  }
  return files;
}

function isDomainGuide(file) {
  return file.startsWith('docs/ai/domains/') && !posix.basename(file).startsWith('_');
}

function checkSize(root, file, limits, add) {
  let limit = null;
  let label = '';
  if (file === 'docs/ai/00-start-here.md') {
    [limit, label] = [limits.routerMaxKB, 'router limit'];
  } else if (isDomainGuide(file)) {
    [limit, label] = [limits.domainMaxKB, 'domain limit'];
  } else if (/^docs\/ai\/\d\d-[^/]+\.md$/.test(file)) {
    [limit, label] = [limits.maxFileKB, 'file limit'];
  }
  if (typeof limit !== 'number' || limit <= 0) return;

  const kb = statSync(join(root, file)).size / 1024;
  if (kb > limit) {
    add('error', 'size', file, `${kb.toFixed(1)} KB exceeds the ${label} of ${limit} KB; split it (docs/ai/08-knowledge-capture.md, Size Limits)`);
  }
}

function checkLinks(root, file, text, limits, add) {
  // The collected changelog is history: its old paths may be gone on purpose.
  if (file === 'docs/ai/changelog.md') return;

  const roots = (limits.pathRoots ?? []).map(escapeRegex);
  const extensions = (limits.extensions ?? []).map(escapeRegex);
  const repoPath = roots.length && extensions.length
    ? new RegExp(`^(?:${roots.join('|')})/[^\\s]+\\.(?:${extensions.join('|')})$`)
    : null;
  const fileDir = dirname(join(root, file));

  let inFence = false;
  text.split(/\r?\n/).forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;

    for (const match of line.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1].replace(/^<|>$/g, '');
      if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
      const path = safeDecode(target.split('#')[0]);
      if (path && !existsSync(join(fileDir, path))) {
        add('error', 'link', file, `link target "${target}" not found`, index + 1);
      }
    }

    if (!repoPath) return;
    for (const match of line.matchAll(/`([^`]+)`/g)) {
      const reference = match[1].trim().replace(/[,.;:)]$/, '');
      if (/[*?<>{}]/.test(reference) || !repoPath.test(reference)) continue;
      if (!existsSync(join(root, reference))) {
        add('error', 'path', file, `\`${reference}\` not found in the repository`, index + 1);
      }
    }
  });
}

function checkDomain(file, text, limits, today, add) {
  const verified = text.match(/Last verified:\s*(\d{4}-\d{2}-\d{2})/);
  if (!verified) {
    add('warning', 'last-verified', file, /Last verified:/.test(text)
      ? '"Last verified" has no date yet; set it once the guide is verified against the code'
      : 'no "Last verified: YYYY-MM-DD" line');
  } else {
    const days = Math.floor((today - new Date(`${verified[1]}T00:00:00Z`)) / DAY_MS);
    if (Number.isNaN(days)) {
      add('warning', 'last-verified', file, `"${verified[1]}" is not a valid date`);
    } else if (typeof limits.staleDays === 'number' && days > limits.staleDays) {
      add('warning', 'stale', file, `Last verified ${verified[1]} is ${days} days old (limit ${limits.staleDays}); re-verify it`);
    }
  }

  const headings = new Set([...text.matchAll(/^##\s+(.+?)\s*$/gm)].map((match) => match[1].toLowerCase()));
  for (const heading of limits.domainRequiredHeadings ?? []) {
    if (!headings.has(heading.toLowerCase())) {
      add('warning', 'heading', file, `missing "## ${heading}" (docs/ai/domains/_template.md)`);
    }
  }
}

function checkFragments(root, add) {
  for (const fragment of readFragments(root)) {
    for (const problem of fragment.problems) add('error', 'fragment', fragment.path, problem);
  }
}

function checkManaged(root, manifest, kit, add) {
  for (const [file, record] of Object.entries(manifest?.files ?? {})) {
    if (record.source !== 'kit') continue;
    const text = readText(join(root, file));
    if (text === null) {
      add('warning', 'managed', file, `kit-managed file is missing; run \`${kit} update\` to restore it`);
      continue;
    }

    let current = text;
    if (record.kind === 'managed-block') {
      const start = text.indexOf(START_MARKER);
      const end = text.indexOf(END_MARKER);
      if (start < 0 || end < start) {
        add('warning', 'managed', file, 'ai-docs managed markers are missing or out of order');
        continue;
      }
      current = text.slice(start + START_MARKER.length, end).trim();
    }

    if (sha256(current) !== record.sha256) {
      add('warning', 'managed', file, 'kit-managed content was edited locally and will be replaced by a kit update; move project rules to docs/ai/project-config.md or an owned file');
    }
  }
}

function report({ docs, problems, pending, notes, errors, warnings, failed, strict, kit }, log) {
  for (const note of notes) log(`note: ${note}`);

  const order = { error: 0, warning: 1 };
  const sorted = [...problems].sort((a, b) => order[a.level] - order[b.level] || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  for (const problem of sorted) {
    const where = problem.line ? `${problem.file}:${problem.line}` : problem.file;
    log(`${problem.level === 'error' ? 'ERROR' : 'WARN '}  ${problem.rule.padEnd(13)} ${where}  ${problem.message}`);
  }

  if (pending.length) {
    const total = pending.reduce((sum, item) => sum + item.count, 0);
    log(`info: ${total} "Pending" section(s) in ${pending.length} file(s); run \`${kit} onboard\` to fill them.`);
  }

  log('');
  const verdict = failed ? 'FAILED' : 'passed';
  const mode = strict ? ' (strict: warnings fail)' : '';
  log(`ai-docs check ${verdict}: ${errors} error(s), ${warnings} warning(s) in ${docs.length} file(s)${mode}.`);
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
