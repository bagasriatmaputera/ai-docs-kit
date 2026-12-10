import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultAnswers, projectConfig } from '../src/config.js';
import { loadPresets } from '../src/presets.js';
import { toYaml } from '../src/render.js';
import { parseYaml } from '../src/yaml.js';

test('parseYaml reads back everything toYaml writes for every preset', () => {
  for (const preset of Object.values(loadPresets())) {
    const config = projectConfig(defaultAnswers(preset, { name: 'demo "quoted"', description: 'Says: hi # not a comment' }));
    assert.deepEqual(parseYaml(toYaml(config)), config, preset.id);
  }
});

test('parseYaml accepts hand-edited forms', () => {
  const yaml = [
    '# comment line',
    'project:',
    '  name: shop   # trailing comment',
    "  description: 'It''s fine'",
    'ui:',
    '  enabled: false',
    '  qaWidths: [1440, 390]',
    'highRiskAreas:',
    '- payment',
    '- "refund, partial"',
    'empty:',
    'check: { }',
  ].join('\n').replace('check: { }', 'check: {}');

  assert.deepEqual(parseYaml(yaml), {
    project: { name: 'shop', description: "It's fine" },
    ui: { enabled: false, qaWidths: [1440, 390] },
    highRiskAreas: ['payment', 'refund, partial'],
    empty: null,
    check: {},
  });
});

test('parseYaml rejects input outside the supported subset', () => {
  assert.throws(() => parseYaml('a:\n    b: 1\n  c: 2'), /line 3/);
  assert.throws(() => parseYaml('just text'), /cannot read/);
  assert.throws(() => parseYaml('a: {b: 1}'), /flow maps/);
});
