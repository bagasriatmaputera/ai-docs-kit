import { join } from 'node:path';
import { defaultAnswers, projectConfig } from './config.js';
import { detectName, detectPreset } from './detect.js';
import { readManifest, readText } from './files.js';
import { getPreset, loadPresets } from './presets.js';
import { parseYaml } from './yaml.js';

export const PROJECT_CONFIG_PATH = 'docs/ai/project-config.md';

/**
 * Effective project config: defaults from the manifest's preset (or the detected preset),
 * overlaid with the YAML block in docs/ai/project-config.md, which is the source of truth.
 * Returns `notes` describing any fallback so callers can report it.
 */
export function loadProjectConfig(root) {
  const notes = [];
  const manifest = readManifest(root);
  const presets = loadPresets();
  const presetId = manifest?.preset && presets[manifest.preset] ? manifest.preset : detectPreset(root);
  const defaults = projectConfig(defaultAnswers(getPreset(presets, presetId), { name: detectName(root) }));

  const text = readText(join(root, PROJECT_CONFIG_PATH));
  if (text === null) {
    notes.push(`${PROJECT_CONFIG_PATH} not found; using ${presetId} preset defaults.`);
    return { config: defaults, manifest, notes };
  }

  const block = text.match(/```ya?ml\r?\n([\s\S]*?)```/);
  if (!block) {
    notes.push(`${PROJECT_CONFIG_PATH} has no \`\`\`yaml block; using ${presetId} preset defaults.`);
    return { config: defaults, manifest, notes };
  }

  try {
    const raw = parseYaml(block[1]);
    return { config: deepMerge(defaults, raw), raw, defaults, manifest, notes };
  } catch (error) {
    notes.push(`${PROJECT_CONFIG_PATH}: ${error.message}; using ${presetId} preset defaults.`);
    return { config: defaults, manifest, notes };
  }
}

/** Dotted keys present in `defaults` but absent from `raw` (objects are walked, lists are leaves). */
export function missingKeys(defaults, raw, prefix = '') {
  const missing = [];
  for (const [key, value] of Object.entries(defaults)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (!raw || !Object.prototype.hasOwnProperty.call(raw, key)) {
      missing.push(path);
    } else if (isPlainObject(value) && isPlainObject(raw[key])) {
      missing.push(...missingKeys(value, raw[key], path));
    }
  }
  return missing;
}

export function deepMerge(base, override) {
  const result = { ...base };
  for (const [key, value] of Object.entries(override ?? {})) {
    const current = result[key];
    const bothObjects = isPlainObject(current) && isPlainObject(value);
    result[key] = bothObjects ? deepMerge(current, value) : value;
  }
  return result;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
