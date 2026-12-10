import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseArgs } from '../src/args.js';
import { composeAgents, END_MARKER, START_MARKER } from '../src/agents.js';
import { listFiles } from '../src/files.js';
import { KIT_ROOT, TEMPLATES_DIR } from '../src/paths.js';
import { render, toYaml } from '../src/render.js';

test('render replaces known variables and rejects unknown ones', () => {
  assert.equal(render('Hi {{name}}, {files} stays', { name: 'Ana' }), 'Hi Ana, {files} stays');
  assert.throws(() => render('{{missing}}', {}), /Unknown template variable/);
});

test('toYaml writes nested objects, lists, and quoted strings', () => {
  const yaml = toYaml({ a: { b: 'x"y', n: 3, on: true }, list: ['p', 'q'], none: [] });
  assert.equal(yaml, 'a:\n  b: "x\\"y"\n  n: 3\n  on: true\nlist:\n  - "p"\n  - "q"\nnone: []');
});

test('managed templates contain no placeholders, so they can be copied verbatim', () => {
  for (const path of listFiles(join(TEMPLATES_DIR, 'managed'))) {
    assert.doesNotMatch(readFileSync(join(TEMPLATES_DIR, 'managed', path), 'utf8'), /\{\{/, path);
  }
  assert.doesNotMatch(readFileSync(join(TEMPLATES_DIR, 'agents', 'managed-block.md'), 'utf8'), /\{\{/);
});

test('no template or source tells anyone to run a bare `npx ai-docs <command>`', () => {
  const bare = /npx ai-docs (?:init|onboard|prompt|new-domain|change|check|update|collect)\b/;
  for (const dir of ['templates', 'src']) {
    for (const path of listFiles(join(KIT_ROOT, dir))) {
      assert.doesNotMatch(readFileSync(join(KIT_ROOT, dir, path), 'utf8'), bare, `${dir}/${path}`);
    }
  }
});

test('composeAgents creates, replaces, merges, and refuses broken markers', () => {
  const created = composeAgents(null, 'BLOCK', 'PROJECT');
  assert.equal(created.mode, 'created');
  assert.equal(created.content, `${START_MARKER}\nBLOCK\n${END_MARKER}\n\nPROJECT\n`);

  const replaced = composeAgents(`intro\n${START_MARKER}\nOLD\n${END_MARKER}\nmine`, 'NEW', 'PROJECT');
  assert.equal(replaced.mode, 'block-replaced');
  assert.equal(replaced.content, `intro\n${START_MARKER}\nNEW\n${END_MARKER}\nmine`);

  const merged = composeAgents('# Existing rules\n', 'BLOCK', 'PROJECT');
  assert.equal(merged.mode, 'merged');
  assert.ok(merged.content.endsWith('# Existing rules\n'));

  assert.equal(composeAgents(`${START_MARKER} only`, 'BLOCK', 'PROJECT').mode, 'broken-markers');
});

test('parseArgs handles values, booleans, short flags, and camelCase', () => {
  const { positionals, flags } = parseArgs(['init', '--preset', 'node', '--dry-run', '-y', '--name=demo app']);
  assert.deepEqual(positionals, ['init']);
  assert.deepEqual(flags, { preset: 'node', dryRun: true, yes: true, name: 'demo app' });
  assert.throws(() => parseArgs(['--preset']), /Missing value/);
});
