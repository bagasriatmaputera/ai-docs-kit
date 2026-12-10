import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { test } from 'node:test';
import { change } from '../src/commands/change.js';
import { init } from '../src/commands/init.js';
import { prompt } from '../src/commands/prompt.js';
import { silent, tempProject } from './helpers.js';

test('change creates a uniquely named fragment with a TODO body', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'demo' }, silent);

  const file = change('orders', 'Add orders guide', { dir }, { ...silent, now: new Date('2026-12-10T08:00:00Z') });
  assert.match(basename(file), /^2026-12-10-orders-[0-9a-f]{8}\.md$/);
  assert.equal(readFileSync(file, 'utf8'), '## 2026-12-10 - Add orders guide\n\n- TODO: summarize the guidance change and reference its repository paths.\n');

  assert.throws(() => change('Bad Slug', 'x', { dir }, silent), /Usage/);
  assert.throws(() => change('ok', '', { dir }, silent), /one non-empty line/);
});

test('prompt fills the project name and requires a domain for study-domain', async (t) => {
  const dir = tempProject(t);
  await init({ dir, yes: true, preset: 'node', name: 'shop' }, silent);

  assert.match(prompt('onboard', { dir }, silent), /\(shop\)/);
  assert.match(prompt('study-domain', { dir, domain: 'orders' }, silent), /docs\/ai\/domains\/orders\.md/);
  assert.throws(() => prompt('study-domain', { dir }, silent), /--domain/);
  assert.throws(() => prompt('nope', { dir }, silent), /Unknown prompt/);
});

test('prompt and change require an initialized project', (t) => {
  const dir = tempProject(t);
  assert.throws(() => prompt('onboard', { dir }, silent), /ai-docs init/);
  assert.throws(() => change('ai', 'x', { dir }, silent), /ai-docs init/);
});
