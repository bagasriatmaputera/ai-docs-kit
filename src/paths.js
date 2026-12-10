import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TEMPLATES_DIR = join(KIT_ROOT, 'templates');
export const PRESETS_DIR = join(KIT_ROOT, 'presets');
export const MANIFEST_NAME = '.ai-docs.json';

const pkg = JSON.parse(readFileSync(join(KIT_ROOT, 'package.json'), 'utf8').replace(/^﻿/, ''));
export const KIT_VERSION = pkg.version;

/** Where projects fetch the kit from, e.g. `github:owner/ai-docs-kit` (package.json "kitSource"). */
export const KIT_SOURCE = pkg.kitSource;

/**
 * The pinned command projects use to run this kit version. The bare name `npx ai-docs` is never
 * used: in a project without the kit installed, npx would resolve it from the public npm registry.
 */
export function kitCommand(version = KIT_VERSION) {
  return `npx --yes ${KIT_SOURCE}#v${version}`;
}
