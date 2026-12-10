import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { UserError } from '../errors.js';
import { readFragments } from '../fragments.js';
import { kitCommand } from '../paths.js';

const CHANGELOG = 'docs/ai/changelog.md';
const TITLE = '# AI Guidance Changelog';
const LOCK = 'docs/ai/.changelog-collect.lock';

/**
 * Collect changelog fragments into docs/ai/changelog.md, newest first, below the title.
 * Preview by default; `--write` inserts the entries and only then removes the exact source fragments.
 * Each entry carries an id + content digest marker, so a rerun after an interruption never duplicates
 * an entry and a changed, already-collected fragment is rejected instead of rewriting history.
 */
export function collect(flags = {}, { log = console.log } = {}) {
  const root = resolve(flags.dir ?? process.cwd());
  const target = join(root, CHANGELOG);
  if (!existsSync(target)) {
    throw new UserError(`${CHANGELOG} not found in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const lockPath = join(root, LOCK);
  let lock;
  try {
    lock = openSync(lockPath, 'wx');
  } catch {
    throw new UserError(`${LOCK} exists: another collection may be running. If none is, delete that file and retry.`);
  }

  try {
    return run(root, target, Boolean(flags.write), log);
  } finally {
    closeSync(lock);
    rmSync(lockPath, { force: true });
  }
}

function run(root, target, write, log) {
  const original = readFileSync(target);
  const history = original.toString('utf8');
  const firstLineEnd = history.indexOf('\n');
  if (firstLineEnd < 0 || history.slice(0, firstLineEnd).replace(/\r$/, '') !== TITLE) {
    throw new UserError(`${CHANGELOG} must start with "${TITLE}"; refusing to rewrite history.`);
  }

  const fragments = readFragments(root).sort((a, b) => b.name.localeCompare(a.name));
  const invalid = fragments.filter((fragment) => fragment.problems.length);
  if (invalid.length) {
    for (const fragment of invalid) log(`ERROR  ${fragment.path}  ${fragment.problems.join('; ')}`);
    throw new UserError(`${invalid.length} fragment(s) are not ready; fix them before collecting (nothing was changed).`);
  }

  const entries = fragments.map((fragment) => {
    const id = fragment.name.replace(/\.md$/, '');
    const digest = createHash('sha256').update(fragment.body, 'utf8').digest('hex');
    const recorded = [...history.matchAll(new RegExp(`<!-- ai-change:${escapeRegex(id)} sha256:([0-9a-f]{64}) -->`, 'g'))].map((match) => match[1]);
    if (recorded.length && (recorded.length > 1 || recorded[0] !== digest)) {
      throw new UserError(`${fragment.path} was already collected with different content. Record corrections in a new fragment instead.`);
    }
    const addition = recorded.length ? '' : `<!-- ai-change:${id} sha256:${digest} -->\n${fragment.body}\n\n`;
    return { ...fragment, addition };
  });

  const additions = entries.map((entry) => entry.addition).join('');
  const fresh = entries.filter((entry) => entry.addition).length;

  if (!write) {
    if (!entries.length) {
      log('No fragments to collect.');
    } else {
      log(additions || 'All fragments are already recorded; `--write` only removes them.');
      log(`Preview: ${fresh} new entr${fresh === 1 ? 'y' : 'ies'} from ${entries.length} fragment(s). Run with --write to collect.`);
    }
    return { collected: 0, removed: 0, preview: additions, written: false };
  }

  if (!readFileSync(target).equals(original) || entries.some((entry) => readFileSync(join(root, entry.path), 'utf8') !== entry.raw)) {
    throw new UserError('Files changed during collection; retry from a stable checkout.');
  }

  if (additions) {
    // Keep every byte of the existing history after the title line.
    const head = original.subarray(0, firstLineEnd + 1);
    const tail = original.subarray(firstLineEnd + 1);
    const result = Buffer.concat([head, Buffer.from(`\n${additions}`, 'utf8'), tail]);
    const temporary = `${target}.tmp-${process.pid}`;
    try {
      writeFileSync(temporary, result);
      renameSync(temporary, target);
    } finally {
      rmSync(temporary, { force: true });
    }
  }

  // Remove only the exact fragments that were recorded, after the history write succeeded.
  for (const entry of entries) {
    const path = join(root, entry.path);
    if (readFileSync(path, 'utf8') !== entry.raw) {
      throw new UserError(`${entry.path} changed before cleanup; it was preserved. Rerun collection.`);
    }
    unlinkSync(path);
  }

  log(`Collected ${fresh} new entr${fresh === 1 ? 'y' : 'ies'}; removed ${entries.length} fragment(s).`);
  log(`Review and commit ${CHANGELOG} together with the removed fragments.`);
  return { collected: fresh, removed: entries.length, preview: additions, written: true };
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
