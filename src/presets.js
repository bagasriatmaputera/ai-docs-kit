import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { PRESETS_DIR } from './paths.js';
import { UserError } from './errors.js';

/** All presets keyed by id (file name without `.json`), with `generic` last. */
export function loadPresets() {
  const presets = {};
  const ids = readdirSync(PRESETS_DIR)
    .filter((file) => file.endsWith('.json'))
    .map((file) => basename(file, '.json'))
    .sort((a, b) => (a === 'generic') - (b === 'generic') || a.localeCompare(b));

  for (const id of ids) {
    presets[id] = { id, ...JSON.parse(readFileSync(join(PRESETS_DIR, `${id}.json`), 'utf8')) };
  }
  return presets;
}

export function getPreset(presets, id) {
  const preset = presets[id];
  if (!preset) {
    throw new UserError(`Unknown preset "${id}". Available: ${Object.keys(presets).join(', ')}`);
  }
  return preset;
}
