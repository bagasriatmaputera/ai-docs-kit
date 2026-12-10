import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TEMPLATES_DIR = join(KIT_ROOT, 'templates');
export const PRESETS_DIR = join(KIT_ROOT, 'presets');
export const MANIFEST_NAME = '.ai-docs.json';

export const KIT_VERSION = JSON.parse(readFileSync(join(KIT_ROOT, 'package.json'), 'utf8')).version;
