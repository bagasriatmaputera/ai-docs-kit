import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { composeAgents, END_MARKER, START_MARKER } from '../agents.js';
import { defaultAnswers, templateVars } from '../config.js';
import { UserError } from '../errors.js';
import { listFiles, readManifest, readText, sha256, writeText } from '../files.js';
import { changesBetween, compareVersions, majorOf } from '../kit-changelog.js';
import { KIT_SOURCE, KIT_VERSION, kitCommand, MANIFEST_NAME, TEMPLATES_DIR } from '../paths.js';
import { getPreset, loadPresets } from '../presets.js';
import { deepMerge, loadProjectConfig, missingKeys, PROJECT_CONFIG_PATH } from '../project-config.js';
import { render } from '../render.js';

/**
 * Bring a project's kit-managed files to this kit version.
 * - A managed file is replaced only when it is unchanged since the kit wrote it.
 * - A locally edited managed file is kept and reported, unless --force.
 * - Owned files are never modified; owned templates new in this kit version are created if absent.
 * - project-config.md is never modified; config keys new in this version are reported.
 */
export function update(flags = {}, { log = console.log } = {}) {
  const root = resolve(flags.dir ?? process.cwd());
  const manifest = readManifest(root);
  if (!manifest) {
    throw new UserError(`No ${MANIFEST_NAME} in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const installed = manifest.kitVersion ?? '0.0.0';
  if (compareVersions(installed, KIT_VERSION) > 0 && !flags.force) {
    throw new UserError(`This project uses kit ${installed}, newer than this kit (${KIT_VERSION}). Use the newer kit, or --force to downgrade managed files.`);
  }
  if (majorOf(KIT_VERSION) > majorOf(installed) && !flags.major) {
    throw new UserError(`Kit ${KIT_VERSION} is a major update from ${installed}. Read its migration notes in the kit CHANGELOG, then re-run with --major.`);
  }

  const presets = loadPresets();
  const preset = getPreset(presets, presets[manifest.preset] ? manifest.preset : 'generic');
  const answers = deepMerge(defaultAnswers(preset, { name: manifest.answers?.project?.name ?? '' }), manifest.answers ?? {});
  const date = new Date().toISOString().slice(0, 10);
  const vars = templateVars(answers, preset.label, date);

  const projectConfig = loadProjectConfig(root);
  const kitItem = planKitCommand(root, projectConfig);
  const plan = [
    ...planManaged(root, manifest, Boolean(flags.force)),
    planAgents(root, manifest, vars, Boolean(flags.force)),
    ...planOwned(root, manifest, answers, vars),
    ...(kitItem ? [kitItem] : []),
  ];

  const changes = changesBetween(installed, KIT_VERSION);
  log(`ai-docs update: ${installed} -> ${KIT_VERSION}`);
  if (changes.length) {
    log('');
    for (const change of changes) {
      log(`## ${change.heading}`);
      log(change.body);
      log('');
    }
  }

  const visible = plan.filter((item) => item.action !== 'unchanged');
  log(visible.length ? '' : 'All kit-managed files are already current.');
  for (const item of visible) {
    log(`  ${item.action.padEnd(10)} ${item.path}${item.note ? `  (${item.note})` : ''}`);
  }

  const { raw, defaults } = projectConfig;
  // kit.command is handled by planKitCommand, so it is not reported as an unset key.
  const newKeys = raw && defaults ? missingKeys(defaults, raw).filter((key) => key !== 'kit' && !key.startsWith('kit.')) : [];
  if (newKeys.length) {
    log('');
    log(`info: ${PROJECT_CONFIG_PATH} does not set ${newKeys.join(', ')}; defaults apply. Add them there to customize.`);
  }

  const conflicts = plan.filter((item) => item.action === 'kept');
  if (flags.dryRun) {
    log('');
    log('Dry run: nothing was written.');
    return { plan, written: false, conflicts };
  }

  const files = { ...manifest.files };
  for (const item of plan) {
    if (item.content !== null) writeText(join(root, item.path), item.content);
    if (item.record === null) delete files[item.path];
    else if (item.record) files[item.path] = item.record;
  }
  const nextAnswers = kitItem?.kitCommand ? { ...manifest.answers, kit: { command: kitItem.kitCommand } } : manifest.answers;
  const next = { ...manifest, kitVersion: KIT_VERSION, updatedAt: date, answers: nextAnswers, files };
  writeText(join(root, MANIFEST_NAME), `${JSON.stringify(next, null, 2)}\n`);

  log('');
  log(`Updated to ${KIT_VERSION}. Review the diff, run \`${kitCommand()} check\`, then commit.`);
  if (conflicts.length) {
    log(`${conflicts.length} locally edited file(s) were kept. Move project-specific rules to ${PROJECT_CONFIG_PATH} or an owned file, then re-run with --force to take the kit version.`);
  }
  return { plan, written: true, conflicts };
}

function planManaged(root, manifest, force) {
  const plan = [];
  const shipped = listFiles(join(TEMPLATES_DIR, 'managed'));

  for (const path of shipped) {
    const content = readFileSync(join(TEMPLATES_DIR, 'managed', path), 'utf8');
    const record = { kind: 'managed', source: 'kit', sha256: sha256(content) };
    const existing = readText(join(root, path));
    const previous = manifest.files?.[path];

    if (existing === null) {
      plan.push({ path, action: 'create', content, record });
    } else if (sha256(existing) === record.sha256) {
      plan.push({ path, action: 'unchanged', content: null, record });
    } else if (previous?.source === 'kit' && sha256(existing) === previous.sha256) {
      plan.push({ path, action: 'update', content, record });
    } else if (force) {
      plan.push({ path, action: 'replace', note: 'local edits discarded (--force)', content, record });
    } else {
      const why = previous?.source === 'kit' ? 'edited locally' : 'existed before the kit';
      plan.push({ path, action: 'kept', note: `${why}; --force takes the kit version`, content: null, record: previous ?? { kind: 'managed', source: 'existing', sha256: sha256(existing) } });
    }
  }

  for (const [path, previous] of Object.entries(manifest.files ?? {})) {
    if (previous.kind === 'managed' && !shipped.includes(path)) {
      plan.push({ path, action: 'obsolete', note: 'no longer shipped by the kit; delete it if nothing links to it', content: null, record: null });
    }
  }
  return plan;
}

function planAgents(root, manifest, vars, force) {
  const path = 'AGENTS.md';
  const block = readFileSync(join(TEMPLATES_DIR, 'agents', 'managed-block.md'), 'utf8');
  const record = { kind: 'managed-block', source: 'kit', sha256: sha256(block.trim()) };
  const existing = readText(join(root, path));

  if (existing === null) {
    const section = render(readFileSync(join(TEMPLATES_DIR, 'agents', 'project-section.md'), 'utf8'), vars);
    return { path, action: 'create', content: composeAgents(null, block, section).content, record };
  }

  const start = existing.indexOf(START_MARKER);
  const end = existing.indexOf(END_MARKER);
  if (start < 0 || end < start) {
    return { path, action: 'kept', note: 'ai-docs markers missing or out of order; restore them to receive updates', content: null, record: manifest.files?.[path] };
  }

  const current = sha256(existing.slice(start + START_MARKER.length, end).trim());
  const previous = manifest.files?.[path];
  if (current === record.sha256) {
    return { path, action: 'unchanged', content: null, record };
  }
  if ((previous?.source === 'kit' && current === previous.sha256) || force) {
    const note = force && current !== previous?.sha256 ? 'managed block replaced; local block edits discarded (--force)' : 'managed block replaced; project rules kept';
    return { path, action: 'update', note, content: composeAgents(existing, block, '').content, record };
  }
  return { path, action: 'kept', note: 'managed block edited locally; --force takes the kit version', content: null, record: previous };
}

/**
 * Keep `kit.command` in project-config.md pointing at this kit version. This is the one targeted
 * edit `update` makes to that owned file: only the kit.command line changes, and a customized
 * command (another source or form) is left alone and reported.
 */
function planKitCommand(root, { raw }) {
  const path = PROJECT_CONFIG_PATH;
  const text = readText(join(root, path));
  const wanted = kitCommand();
  if (text === null) return null;
  if (!raw) {
    return { path, action: 'notice', note: `could not read its yaml block; set kit.command to "${wanted}" yourself`, content: null };
  }

  const current = raw.kit?.command;
  if (current === wanted) return null;

  if (current === undefined || current === null || current === '') {
    const block = text.match(/```ya?ml\r?\n/);
    const insertAt = block.index + block[0].length;
    const lines = raw.kit === undefined ? `kit:\n  command: ${JSON.stringify(wanted)}\n` : null;
    if (lines === null) {
      return { path, action: 'notice', note: `kit.command is empty; set it to "${wanted}" yourself`, content: null };
    }
    return { path, action: 'update', note: 'added kit.command', content: text.slice(0, insertAt) + lines + text.slice(insertAt), kitCommand: wanted };
  }

  const pinned = new RegExp(`^npx --yes ${escapeRegex(KIT_SOURCE)}#v\\d+\\.\\d+\\.\\d+$`);
  const quoted = JSON.stringify(current);
  if (typeof current !== 'string' || !pinned.test(current) || text.split(quoted).length !== 2) {
    return { path, action: 'notice', note: `kit.command is customized; this kit expects "${wanted}"`, content: null };
  }
  return { path, action: 'update', note: `kit.command ${current.split('#')[1]} -> v${KIT_VERSION}`, content: text.replace(quoted, JSON.stringify(wanted)), kitCommand: wanted };
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function planOwned(root, manifest, answers, vars) {
  const plan = [];
  for (const path of listFiles(join(TEMPLATES_DIR, 'owned'))) {
    if (path === 'CLAUDE.md' && !answers.claude) continue;
    if (path === 'docs/ai/05-ui-standards.md' && !answers.ui?.enabled) continue;
    // A known owned file that is missing was deleted on purpose; never recreate it.
    if (manifest.files?.[path] || readText(join(root, path)) !== null) continue;

    const content = render(readFileSync(join(TEMPLATES_DIR, 'owned', path), 'utf8'), vars);
    plan.push({ path, action: 'create', note: 'new owned file in this kit version', content, record: { kind: 'owned' } });
  }
  return plan;
}
