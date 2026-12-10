import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { END_MARKER, START_MARKER } from '../src/agents.js';
import { check } from '../src/commands/check.js';
import { init } from '../src/commands/init.js';
import { update } from '../src/commands/update.js';
import { sha256 } from '../src/files.js';
import { KIT_SOURCE, KIT_VERSION, TEMPLATES_DIR } from '../src/paths.js';
import { silent, tempProject } from './helpers.js';

const read = (dir, path) => readFileSync(join(dir, path), 'utf8');
const manifestOf = (dir) => JSON.parse(read(dir, '.ai-docs.json'));
const saveManifest = (dir, manifest) => writeFileSync(join(dir, '.ai-docs.json'), JSON.stringify(manifest, null, 2));

/** A project that looks as if an older kit installed it: some managed files hold "old" kit content. */
async function olderProject(t) {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);
  const manifest = manifestOf(dir);
  manifest.kitVersion = '0.2.0';

  // Unchanged since the old kit wrote it: must be updated.
  writeFileSync(join(dir, 'docs/ai/09-improvement-policy.md'), 'old kit 09\n');
  manifest.files['docs/ai/09-improvement-policy.md'].sha256 = sha256('old kit 09\n');

  // Edited locally after the old kit wrote it: must be kept.
  writeFileSync(join(dir, 'docs/ai/11-testing-policy.md'), 'old kit 11 plus a local rule\n');
  manifest.files['docs/ai/11-testing-policy.md'].sha256 = sha256('old kit 11\n');

  // Old managed AGENTS block, untouched locally, with a project rule below the markers.
  writeFileSync(join(dir, 'AGENTS.md'), `${START_MARKER}\nold block\n${END_MARKER}\n\n## Project-Specific Rules\n\n- Keep me.\n`);
  manifest.files['AGENTS.md'].sha256 = sha256('old block');

  // A managed file the kit no longer ships.
  manifest.files['docs/ai/99-retired.md'] = { kind: 'managed', source: 'kit', sha256: 'x' };

  // An owned template that did not exist in the old kit, and an owned file the team deleted.
  rmSync(join(dir, 'docs/ai/domains/_template.md'));
  delete manifest.files['docs/ai/domains/_template.md'];
  rmSync(join(dir, 'docs/ai/04-feature-map.md'));

  saveManifest(dir, manifest);
  return dir;
}

test('update replaces unchanged managed files, keeps local edits and owned files, and reports kit changes', async (t) => {
  const dir = await olderProject(t);
  const owned = read(dir, 'docs/ai/00-start-here.md');
  const lines = [];
  const result = update({ dir }, { log: (line) => lines.push(line) });
  const actions = Object.fromEntries(result.plan.map((item) => [item.path, item.action]));

  assert.equal(actions['docs/ai/09-improvement-policy.md'], 'update');
  assert.equal(read(dir, 'docs/ai/09-improvement-policy.md'), read(TEMPLATES_DIR, 'managed/docs/ai/09-improvement-policy.md'));

  assert.equal(actions['docs/ai/11-testing-policy.md'], 'kept');
  assert.equal(read(dir, 'docs/ai/11-testing-policy.md'), 'old kit 11 plus a local rule\n');
  assert.equal(result.conflicts.length, 1);

  assert.equal(actions['AGENTS.md'], 'update');
  const agents = read(dir, 'AGENTS.md');
  assert.ok(!agents.includes('old block'));
  assert.ok(agents.endsWith('## Project-Specific Rules\n\n- Keep me.\n'));

  assert.equal(actions['docs/ai/99-retired.md'], 'obsolete');
  assert.equal(actions['docs/ai/domains/_template.md'], 'create');
  assert.ok(existsSync(join(dir, 'docs/ai/domains/_template.md')));
  assert.ok(!existsSync(join(dir, 'docs/ai/04-feature-map.md')), 'a deleted owned file is not recreated');
  assert.equal(read(dir, 'docs/ai/00-start-here.md'), owned);

  const manifest = manifestOf(dir);
  assert.equal(manifest.kitVersion, KIT_VERSION);
  assert.equal(manifest.files['docs/ai/99-retired.md'], undefined);
  assert.equal(manifest.files['docs/ai/11-testing-policy.md'].sha256, sha256('old kit 11\n'));
  assert.ok(lines.some((line) => line.startsWith(`## ${KIT_VERSION}`)), 'prints the kit changelog since 0.2.0');

  // Running again changes nothing but still reports the kept edit.
  const again = update({ dir }, silent);
  assert.deepEqual(again.plan.filter((item) => !['unchanged', 'kept'].includes(item.action)), []);
});

test('update --force takes the kit version of locally edited files; --dry-run writes nothing', async (t) => {
  const dir = await olderProject(t);
  const before = read(dir, '.ai-docs.json');
  update({ dir, dryRun: true }, silent);
  assert.equal(read(dir, '.ai-docs.json'), before);
  assert.equal(read(dir, 'docs/ai/09-improvement-policy.md'), 'old kit 09\n');

  update({ dir, force: true }, silent);
  assert.equal(read(dir, 'docs/ai/11-testing-policy.md'), read(TEMPLATES_DIR, 'managed/docs/ai/11-testing-policy.md'));
  assert.deepEqual(check({ dir }, silent).problems.filter((problem) => problem.rule === 'managed'), []);
});

test('update moves a pinned kit.command forward, adds a missing one, and leaves a custom one', async (t) => {
  const configPath = (dir) => join(dir, 'docs/ai/project-config.md');
  const current = `npx --yes ${KIT_SOURCE}#v${KIT_VERSION}`;

  const pinned = await olderProject(t);
  writeFileSync(configPath(pinned), read(pinned, 'docs/ai/project-config.md').replace(current, `npx --yes ${KIT_SOURCE}#v0.3.0`));
  const before = read(pinned, 'docs/ai/project-config.md');
  let item = update({ dir: pinned }, silent).plan.find((entry) => entry.path === 'docs/ai/project-config.md');
  assert.equal(item.action, 'update');
  assert.equal(read(pinned, 'docs/ai/project-config.md'), before.replace(`#v0.3.0`, `#v${KIT_VERSION}`));
  assert.equal(manifestOf(pinned).answers.kit.command, current);

  const missing = await olderProject(t);
  writeFileSync(configPath(missing), read(missing, 'docs/ai/project-config.md').replace(/^kit:\n {2}command: .*\n/m, ''));
  item = update({ dir: missing }, silent).plan.find((entry) => entry.path === 'docs/ai/project-config.md');
  assert.equal(item.note, 'added kit.command');
  assert.match(read(missing, 'docs/ai/project-config.md'), new RegExp(`\`\`\`yaml\\nkit:\\n {2}command: "${current.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"\\nproject:`));

  const custom = await olderProject(t);
  writeFileSync(configPath(custom), read(custom, 'docs/ai/project-config.md').replace(current, 'node ../ai-docs-kit/bin/ai-docs.js'));
  const customBefore = read(custom, 'docs/ai/project-config.md');
  const result = update({ dir: custom }, silent);
  item = result.plan.find((entry) => entry.path === 'docs/ai/project-config.md');
  assert.equal(item.action, 'notice');
  assert.equal(read(custom, 'docs/ai/project-config.md'), customBefore);
  assert.equal(result.conflicts.length, 1, 'a custom kit.command is not counted as a file conflict');
});

test('update reports config keys the project has not set, and refuses a newer project', async (t) => {
  const dir = await olderProject(t);
  const configPath = join(dir, 'docs/ai/project-config.md');
  writeFileSync(configPath, read(dir, 'docs/ai/project-config.md').replace(/\n {4}- "Scope And Ownership"\n {4}- "Source Of Truth"\n {4}- "Focused Verification"/, '').replace(/ {2}domainRequiredHeadings:\n/, ''));
  const lines = [];
  update({ dir }, { log: (line) => lines.push(line) });
  assert.ok(lines.some((line) => line.includes('does not set check.domainRequiredHeadings')), lines.join('\n'));

  const manifest = manifestOf(dir);
  manifest.kitVersion = '99.0.0';
  saveManifest(dir, manifest);
  assert.throws(() => update({ dir }, silent), /newer than this kit/);
});
