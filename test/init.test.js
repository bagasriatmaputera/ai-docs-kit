import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { END_MARKER, START_MARKER } from '../src/agents.js';
import { createAsker } from '../src/ask.js';
import { init } from '../src/commands/init.js';
import { listFiles } from '../src/files.js';
import { silent, tempProject } from './helpers.js';

test('init --yes installs managed, owned, and AGENTS files with a manifest', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'codeigniter', name: 'demo' }, silent);

  for (const path of ['AGENTS.md', 'CLAUDE.md', 'docs/ai/00-start-here.md', 'docs/ai/07-completion-checklist.md',
    'docs/ai/05-ui-standards.md', 'docs/ai/project-config.md', 'docs/ai/domains/_template.md', 'docs/ai/local/.gitignore', '.ai-docs.json']) {
    assert.ok(existsSync(join(dir, path)), `${path} should exist`);
  }

  for (const path of listFiles(dir)) {
    assert.doesNotMatch(readFileSync(join(dir, path), 'utf8'), /\{\{\w+\}\}/, `${path} has an unrendered placeholder`);
  }

  const agents = readFileSync(join(dir, 'AGENTS.md'), 'utf8');
  assert.ok(agents.startsWith(START_MARKER));
  assert.ok(agents.includes(END_MARKER));
  assert.ok(agents.includes('## Project-Specific Rules'));

  const config = readFileSync(join(dir, 'docs/ai/project-config.md'), 'utf8');
  assert.match(config, /name: "demo"/);
  assert.match(config, /lint: "php -l \{files\}"/);

  const manifest = JSON.parse(readFileSync(join(dir, '.ai-docs.json'), 'utf8'));
  assert.equal(manifest.preset, 'codeigniter');
  assert.equal(manifest.files['docs/ai/07-completion-checklist.md'].kind, 'managed');
  assert.equal(manifest.files['docs/ai/00-start-here.md'].kind, 'owned');
  assert.equal(manifest.files['AGENTS.md'].kind, 'managed-block');
});

test('init refuses an initialized project unless --force, and --force keeps owned files', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);
  await assert.rejects(init({ dir, yes: true, preset: 'node' }, silent), /already initialized/);

  writeFileSync(join(dir, 'docs/ai/00-start-here.md'), 'my routing table\n');
  writeFileSync(join(dir, 'docs/ai/07-completion-checklist.md'), 'stale copy\n');
  await init({ dir, yes: true, preset: 'node', force: true }, silent);

  assert.equal(readFileSync(join(dir, 'docs/ai/00-start-here.md'), 'utf8'), 'my routing table\n');
  assert.notEqual(readFileSync(join(dir, 'docs/ai/07-completion-checklist.md'), 'utf8'), 'stale copy\n');
});

test('init keeps an existing AGENTS.md below the managed block', async (t) => {
  const dir = tempProject(t);
  writeFileSync(join(dir, 'AGENTS.md'), '# Team rules\n\n- Never deploy on Friday.\n');
  await init({ dir, yes: true, preset: 'generic', name: 'demo' }, silent);

  const agents = readFileSync(join(dir, 'AGENTS.md'), 'utf8');
  assert.ok(agents.startsWith(START_MARKER));
  assert.ok(agents.endsWith('# Team rules\n\n- Never deploy on Friday.\n'));
});

test('init skips the UI guide and CLAUDE.md when not wanted, and --dry-run writes nothing', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'python', name: 'api', noClaude: true }, silent);
  assert.ok(!existsSync(join(dir, 'docs/ai/05-ui-standards.md')));
  assert.ok(!existsSync(join(dir, 'CLAUDE.md')));
  assert.doesNotMatch(readFileSync(join(dir, 'docs/ai/00-start-here.md'), 'utf8'), /05-ui-standards/);

  const empty = tempProject(t);
  const result = await init({ dir: empty, yes: true, preset: 'node', dryRun: true }, silent);
  assert.equal(result.written, false);
  assert.deepEqual(listFiles(empty), []);
});

test('interactive init reads answers from piped input', async (t) => {
  const dir = tempProject(t);
  const input = new PassThrough();
  const asker = createAsker({ input, output: new PassThrough() });
  input.end([
    'laravel', // stack
    'shop', // name
    'Online shop for resellers', // description
    '', '-', '', '', // lint (default), static (cleared), test, testSingle
    'payment, refund', // high-risk areas
    'Order totals come from order_items; Never delete paid orders', // protected invariants
    'n', // no UI
    'manual', // scope strategy
    'orders, payments', // scopes
    '', // report format
    'n', // no CLAUDE.md
    'y', // confirm write
  ].join('\n'));

  const { answers } = await init({ dir }, { log: () => {}, asker });
  assert.equal(answers.preset, 'laravel');
  assert.equal(answers.project.name, 'shop');
  assert.equal(answers.commands.static, '');
  assert.deepEqual(answers.highRiskAreas, ['payment', 'refund']);
  assert.deepEqual(answers.protectedInvariants, ['Order totals come from order_items', 'Never delete paid orders']);
  assert.equal(answers.ui.enabled, false);
  assert.deepEqual(answers.commit.scopes, ['orders', 'payments']);
  assert.equal(answers.claude, false);
  assert.match(readFileSync(join(dir, 'AGENTS.md'), 'utf8'), /- Never delete paid orders/);
});
