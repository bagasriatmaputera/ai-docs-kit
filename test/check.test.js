import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { change } from '../src/commands/change.js';
import { check } from '../src/commands/check.js';
import { init } from '../src/commands/init.js';
import { silent, tempProject } from './helpers.js';

const TODAY = new Date('2026-12-10T00:00:00Z');

async function freshProject(t, preset = 'node') {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset, name: 'demo' }, silent);
  return dir;
}

function rules(result, level) {
  return result.problems.filter((problem) => problem.level === level).map((problem) => `${problem.rule} ${problem.file}`);
}

test('a freshly initialized project passes check for every preset', async (t) => {
  for (const preset of ['codeigniter', 'laravel', 'node', 'python', 'flutter', 'generic']) {
    const dir = await freshProject(t, preset);
    const result = check({ dir, strict: true }, { ...silent, today: TODAY });
    assert.deepEqual(result.problems, [], preset);
    assert.equal(result.failed, false, preset);
    assert.ok(result.pending.length > 0, `${preset} should report Pending sections`);
  }
});

test('check reports broken paths and links but ignores code fences, placeholders, and the changelog', async (t) => {
  const dir = await freshProject(t);
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src/real.js'), '');
  appendFileSync(join(dir, 'docs/ai/04-feature-map.md'), [
    '',
    '- Real: `src/real.js`, missing: `src/missing.js`, pattern: `src/*.js`, placeholder: `src/<name>.js`.',
    '- Links: [ok](01-project-overview.md), [bad](nope.md#top), [web](https://example.com), [anchor](#x).',
    '```',
    '`src/inside-fence.js`',
    '```',
  ].join('\n'));
  appendFileSync(join(dir, 'docs/ai/changelog.md'), '\n- Removed `src/old.js`.\n');

  const result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'error').sort(), ['link docs/ai/04-feature-map.md', 'path docs/ai/04-feature-map.md']);
  assert.ok(result.problems.some((problem) => problem.message.includes('src/missing.js')));
  assert.ok(result.problems.some((problem) => problem.message.includes('nope.md#top')));
  assert.equal(result.failed, true);
});

test('check enforces size limits, read from project-config', async (t) => {
  const dir = await freshProject(t);
  appendFileSync(join(dir, 'docs/ai/03-business-rules.md'), `\n${'x'.repeat(41 * 1024)}\n`);
  writeFileSync(join(dir, 'docs/ai/domains/orders.md'), `# Orders\n\nLast verified: 2026-12-01.\n\n## Scope And Ownership\n\n## Source Of Truth\n\n## Focused Verification\n\n${'y'.repeat(4 * 1024)}\n`);

  let result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'error'), ['size docs/ai/03-business-rules.md']);
  assert.match(result.problems[0].message, /file limit of 40 KB/);

  const configPath = join(dir, 'docs/ai/project-config.md');
  writeFileSync(configPath, readFileSync(configPath, 'utf8').replace('domainMaxKB: 30', 'domainMaxKB: 2'));
  result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'error').sort(), ['size docs/ai/03-business-rules.md', 'size docs/ai/domains/orders.md']);
});

test('check warns about stale or incomplete domain guides and fails only in strict mode', async (t) => {
  const dir = await freshProject(t);
  writeFileSync(join(dir, 'docs/ai/domains/orders.md'), '# Orders\n\nLast verified: 2026-01-01.\n\n## Scope And Ownership\n\n## Source Of Truth\n');
  writeFileSync(join(dir, 'docs/ai/domains/billing.md'), '# Billing\n\n## Scope And Ownership\n\n## Source Of Truth\n\n## Focused Verification\n');

  const result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'warning').sort(), [
    'heading docs/ai/domains/orders.md',
    'last-verified docs/ai/domains/billing.md',
    'stale docs/ai/domains/orders.md',
  ]);
  assert.equal(result.failed, false);
  assert.equal(check({ dir, strict: true }, { ...silent, today: TODAY }).failed, true);
});

test('check rejects unfinished or malformed changelog fragments', async (t) => {
  const dir = await freshProject(t);
  const fragment = change('orders', 'Add orders guide', { dir }, silent);
  writeFileSync(join(dir, 'docs/ai/changes/notes.md'), 'free text\n');

  let result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'error').sort(), [`fragment docs/ai/changes/${fragment.split(/[\\/]/).pop()}`, 'fragment docs/ai/changes/notes.md'].sort());

  writeFileSync(fragment, readFileSync(fragment, 'utf8').replace(/- TODO.*/, '- Added `docs/ai/00-start-here.md` routing row.'));
  writeFileSync(join(dir, 'docs/ai/changes/notes.md'), '');
  result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'error'), ['fragment docs/ai/changes/notes.md']);
});

test('check warns when kit-managed content is edited locally, ignoring CRLF conversion', async (t) => {
  const dir = await freshProject(t);
  const checklist = join(dir, 'docs/ai/07-completion-checklist.md');
  writeFileSync(checklist, readFileSync(checklist, 'utf8').replace(/\n/g, '\r\n'));
  assert.deepEqual(check({ dir }, { ...silent, today: TODAY }).problems, []);

  appendFileSync(checklist, '\n- Project-only rule.\n');
  const agents = join(dir, 'AGENTS.md');
  writeFileSync(agents, readFileSync(agents, 'utf8').replace('# Agent Instructions', '# Agent Instructions (edited)'));
  appendFileSync(agents, '\n- Owned rule below the markers is fine.\n');

  const result = check({ dir }, { ...silent, today: TODAY });
  assert.deepEqual(rules(result, 'warning').sort(), ['managed AGENTS.md', 'managed docs/ai/07-completion-checklist.md']);
});

test('check falls back to preset defaults when project-config cannot be read', async (t) => {
  const dir = await freshProject(t);
  writeFileSync(join(dir, 'docs/ai/project-config.md'), '# Project Config\n\n```yaml\ncheck: {broken: 1}\n```\n');
  const result = check({ dir }, { ...silent, today: TODAY });
  assert.match(result.notes[0], /flow maps are not supported; using node preset defaults/);
});
