import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { collect } from '../src/commands/collect.js';
import { init } from '../src/commands/init.js';
import { silent, tempProject } from './helpers.js';

const OLDER = '2026-12-09-orders-aaaaaaaa.md';
const NEWER = '2026-12-10-billing-bbbbbbbb.md';
const HISTORY = '# AI Guidance Changelog\n\n## 2026-11-01 - Earlier entry\n\n- Kept byte for byte.\n';

async function projectWithFragments(t) {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);
  writeFileSync(join(dir, 'docs/ai/changelog.md'), HISTORY);
  writeFileSync(join(dir, 'docs/ai/changes', OLDER), '## 2026-12-09 - Orders guide\n\n- Added `docs/ai/domains/orders.md`.\n');
  writeFileSync(join(dir, 'docs/ai/changes', NEWER), '## 2026-12-10 - Billing guide\n\n- Added billing.\n');
  return dir;
}

const changelog = (dir) => readFileSync(join(dir, 'docs/ai/changelog.md'), 'utf8');
const fragments = (dir) => readdirSync(join(dir, 'docs/ai/changes')).filter((name) => name !== '.gitkeep');

test('collect previews without changing anything', async (t) => {
  const dir = await projectWithFragments(t);
  const result = collect({ dir }, silent);
  assert.equal(result.written, false);
  assert.match(result.preview, /Billing guide[\s\S]*Orders guide/);
  assert.equal(changelog(dir), HISTORY);
  assert.equal(fragments(dir).length, 2);
});

test('collect --write inserts newest first, keeps history, removes fragments, and is safe to rerun', async (t) => {
  const dir = await projectWithFragments(t);
  const result = collect({ dir, write: true }, silent);
  assert.deepEqual([result.collected, result.removed], [2, 2]);
  assert.deepEqual(fragments(dir), []);
  assert.ok(!existsSync(join(dir, 'docs/ai/.changelog-collect.lock')));

  const text = changelog(dir);
  assert.ok(text.startsWith('# AI Guidance Changelog\n\n<!-- ai-change:2026-12-10-billing-bbbbbbbb sha256:'));
  assert.ok(text.indexOf('Billing guide') < text.indexOf('Orders guide'));
  assert.ok(text.endsWith(HISTORY.slice('# AI Guidance Changelog\n'.length)));

  // An interrupted run can leave a recorded fragment behind: rerunning only cleans it up.
  writeFileSync(join(dir, 'docs/ai/changes', OLDER), '## 2026-12-09 - Orders guide\n\n- Added `docs/ai/domains/orders.md`.\n');
  const rerun = collect({ dir, write: true }, silent);
  assert.deepEqual([rerun.collected, rerun.removed], [0, 1]);
  assert.equal(changelog(dir), text);

  // A recorded fragment with different content is rejected and nothing changes.
  writeFileSync(join(dir, 'docs/ai/changes', OLDER), '## 2026-12-09 - Orders guide\n\n- Rewritten.\n');
  assert.throws(() => collect({ dir, write: true }, silent), /already collected with different content/);
  assert.equal(changelog(dir), text);
  assert.ok(!existsSync(join(dir, 'docs/ai/.changelog-collect.lock')), 'the lock is released after a failure');
});

test('collect refuses unfinished fragments, a foreign changelog, or a held lock', async (t) => {
  const dir = await projectWithFragments(t);
  writeFileSync(join(dir, 'docs/ai/changes/2026-12-10-todo-cccccccc.md'), '## 2026-12-10 - Draft\n\n- TODO: fill.\n');
  assert.throws(() => collect({ dir, write: true }, silent), /not ready/);
  assert.equal(changelog(dir), HISTORY);
  assert.equal(fragments(dir).length, 3);

  const other = await projectWithFragments(t);
  writeFileSync(join(other, 'docs/ai/changelog.md'), '# Something else\n');
  assert.throws(() => collect({ dir: other }, silent), /must start with/);

  writeFileSync(join(other, 'docs/ai/.changelog-collect.lock'), '');
  assert.throws(() => collect({ dir: other }, silent), /another collection may be running/);
});
