import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { readText } from './files.js';

/** Guess the project name from package.json, composer.json, or pubspec.yaml; else the folder name. */
export function detectName(root) {
  for (const file of ['package.json', 'composer.json', 'pubspec.yaml']) {
    const text = readText(join(root, file));
    if (text === null) continue;
    if (file === 'pubspec.yaml') {
      const match = text.match(/^name:\s*(\S+)/m);
      if (match) return match[1];
      continue;
    }
    try {
      const name = JSON.parse(text).name;
      if (typeof name === 'string' && name) return name.split('/').pop();
    } catch {
      // Ignore an unreadable manifest and fall back to the folder name.
    }
  }
  return basename(root);
}

/** Guess the preset id from marker files in the project root. */
export function detectPreset(root) {
  const has = (file) => existsSync(join(root, file));
  if (has('spark') && has('app/Config')) return 'codeigniter';
  if (has('artisan')) return 'laravel';
  if (has('pubspec.yaml')) return 'flutter';
  if (has('pyproject.toml') || has('requirements.txt') || has('setup.py')) return 'python';
  if (has('package.json')) return 'node';
  return 'generic';
}
