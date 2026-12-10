import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { composeAgents } from '../agents.js';
import { createAsker } from '../ask.js';
import { defaultAnswers, SCOPE_STRATEGIES, templateVars } from '../config.js';
import { detectName, detectPreset } from '../detect.js';
import { UserError } from '../errors.js';
import { listFiles, readManifest, readText, sha256, writeText } from '../files.js';
import { KIT_VERSION, MANIFEST_NAME, TEMPLATES_DIR } from '../paths.js';
import { getPreset, loadPresets } from '../presets.js';
import { render } from '../render.js';

/**
 * Install AGENTS.md, CLAUDE.md, and docs/ai into a project.
 * Managed files come verbatim from the kit; owned files are rendered once and never overwritten.
 */
export async function init(flags = {}, { log = console.log, asker = null } = {}) {
  const root = resolve(flags.dir ?? process.cwd());
  if (!existsSync(root)) {
    throw new UserError(`Directory not found: ${root}`);
  }
  if (readManifest(root) && !flags.force) {
    throw new UserError(`${MANIFEST_NAME} already exists in ${root}; this project is already initialized. Use --force to re-run init (owned files are still kept).`);
  }

  const presets = loadPresets();
  const interactive = !flags.yes;
  const prompter = interactive ? asker ?? createAsker() : null;

  try {
    let answers;
    if (interactive) {
      answers = await askAnswers(prompter, presets, flags, root, log);
    } else {
      const preset = getPreset(presets, flags.preset ?? detectPreset(root));
      answers = defaultAnswers(preset, { name: flags.name ?? detectName(root), description: flags.description });
      if (flags.noClaude) answers.claude = false;
    }

    const preset = getPreset(presets, answers.preset);
    const date = new Date().toISOString().slice(0, 10);
    const plan = buildPlan(root, answers, templateVars(answers, preset.label, date), Boolean(flags.force));

    log('');
    for (const item of plan) {
      log(`  ${item.action.padEnd(14)} ${item.path}${item.note ? `  (${item.note})` : ''}`);
    }
    log('');

    if (flags.dryRun) {
      log('Dry run: nothing was written.');
      return { root, answers, plan, written: false };
    }

    if (interactive && !(await prompter.confirm('Write these files?', true))) {
      log('Cancelled: nothing was written.');
      return { root, answers, plan, written: false };
    }

    const manifestFiles = {};
    for (const item of plan) {
      if (item.content !== null) writeText(join(root, item.path), item.content);
      manifestFiles[item.path] = item.record;
    }

    const manifest = {
      kit: 'ai-docs-kit',
      kitVersion: KIT_VERSION,
      initializedAt: date,
      preset: answers.preset,
      answers,
      files: manifestFiles,
    };
    writeText(join(root, MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`);

    log(`Done. Wrote ${MANIFEST_NAME} and ${plan.filter((item) => item.content !== null).length} file(s).`);
    log('');
    log('Next steps:');
    log('  1. Review AGENTS.md and docs/ai/project-config.md.');
    const kit = answers.kit.command;
    log(`  2. Run \`${kit} onboard\` and paste the prompt into your AI agent to fill the Pending sections.`);
    log(`  3. Review the agent's changes and run \`${kit} check\`, then commit AGENTS.md, CLAUDE.md, docs/ai, and .ai-docs.json.`);
    log(`  4. Add \`${kit} check\` to CI (see examples/ in the ai-docs-kit repository).`);
    return { root, answers, plan, written: true, manifest };
  } finally {
    if (prompter && !asker) prompter.close();
  }
}

function buildPlan(root, answers, vars, force) {
  const plan = [];

  for (const path of listFiles(join(TEMPLATES_DIR, 'managed'))) {
    const content = readFileSync(join(TEMPLATES_DIR, 'managed', path), 'utf8');
    const existing = readText(join(root, path));
    if (existing !== null && !force) {
      plan.push({ path, action: 'kept', note: 'exists; --force replaces it', content: null, record: { kind: 'managed', source: 'existing', sha256: sha256(existing) } });
    } else {
      plan.push({ path, action: existing === null ? 'create' : 'replace', content, record: { kind: 'managed', source: 'kit', sha256: sha256(content) } });
    }
  }

  for (const path of listFiles(join(TEMPLATES_DIR, 'owned'))) {
    if (path === 'CLAUDE.md' && !answers.claude) continue;
    if (path === 'docs/ai/05-ui-standards.md' && !answers.ui.enabled) continue;

    const existing = readText(join(root, path));
    if (existing !== null) {
      plan.push({ path, action: 'kept', note: 'owned file already exists', content: null, record: { kind: 'owned' } });
    } else {
      const content = render(readFileSync(join(TEMPLATES_DIR, 'owned', path), 'utf8'), vars);
      plan.push({ path, action: 'create', content, record: { kind: 'owned' } });
    }
  }

  const managedBlock = readFileSync(join(TEMPLATES_DIR, 'agents', 'managed-block.md'), 'utf8');
  const projectSection = render(readFileSync(join(TEMPLATES_DIR, 'agents', 'project-section.md'), 'utf8'), vars);
  const agents = composeAgents(readText(join(root, 'AGENTS.md')), managedBlock, projectSection);
  if (agents.mode === 'broken-markers') {
    throw new UserError('AGENTS.md has only one of the ai-docs managed markers; restore or remove both before running init.');
  }
  const notes = {
    created: '',
    'block-replaced': 'managed block replaced; rest kept',
    merged: 'managed block added on top; existing content kept below',
  };
  plan.push({
    path: 'AGENTS.md',
    action: agents.mode === 'created' ? 'create' : 'update',
    note: notes[agents.mode],
    content: agents.content,
    record: { kind: 'managed-block', source: 'kit', sha256: sha256(managedBlock.trim()) },
  });

  return plan;
}

async function askAnswers(ask, presets, flags, root, log) {
  log('ai-docs init: answer each question or press Enter to accept the default in brackets.');
  log('');

  const presetId = flags.preset ?? (await ask.choice(
    'Project stack',
    Object.values(presets).map((preset) => ({ value: preset.id, label: preset.label })),
    detectPreset(root),
  ));
  const preset = getPreset(presets, presetId);

  const name = flags.name ?? (await ask.text('Project name', detectName(root)));
  const description = flags.description ?? (await ask.text('One sentence: what does it do and for whom?', ''));
  const answers = defaultAnswers(preset, { name, description });

  log('');
  log('Verification commands. Use {files} for changed files and {file} for one test file; "-" leaves it empty.');
  for (const [key, label] of [['lint', 'Lint'], ['static', 'Static analysis'], ['test', 'Full test suite'], ['testSingle', 'Single test file']]) {
    const value = await ask.text(label, answers.commands[key] || '-');
    answers.commands[key] = value === '-' ? '' : value;
  }

  log('');
  answers.highRiskAreas = await ask.list('High-risk areas (for example: payment, approval, permissions, queue, external API)', [], ',');
  answers.protectedInvariants = await ask.list('Protected invariants, rules no task may change (optional; onboarding can propose them)', [], ';');

  answers.ui.enabled = await ask.confirm('Does this project have a UI that needs responsive QA?', answers.ui.enabled);
  if (answers.ui.enabled) {
    const widths = await ask.list('Responsive QA widths in px', answers.ui.qaWidths.length ? answers.ui.qaWidths.map(String) : ['1440', '1024', '768', '390'], ',');
    answers.ui.qaWidths = widths.map(Number).filter((width) => Number.isFinite(width) && width > 0);
  } else {
    answers.ui.qaWidths = [];
  }

  answers.commit.scopeStrategy = await ask.choice(
    'Commit scope strategy',
    [
      { value: 'route-prefix', label: 'route-prefix: from the primary route prefix (web apps)' },
      { value: 'folder', label: 'folder: from the top-level module folder' },
      { value: 'package', label: 'package: from the workspace package name (monorepos)' },
      { value: 'manual', label: 'manual: from a fixed list of scopes' },
    ],
    SCOPE_STRATEGIES.includes(answers.commit.scopeStrategy) ? answers.commit.scopeStrategy : 'manual',
  );
  if (answers.commit.scopeStrategy === 'manual') {
    answers.commit.scopeSource = '';
    answers.commit.scopes = await ask.list('Allowed commit scopes', [], ',');
  } else {
    answers.commit.scopeSource = await ask.text('Where routes or modules are declared', answers.commit.scopeSource || '-');
    if (answers.commit.scopeSource === '-') answers.commit.scopeSource = '';
  }

  answers.report.format = await ask.text('Final report format', answers.report.format);
  answers.claude = flags.noClaude ? false : await ask.confirm('Create CLAUDE.md for Claude Code (imports AGENTS.md)?', true);
  return answers;
}
