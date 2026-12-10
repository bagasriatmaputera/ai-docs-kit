import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { MANIFEST_NAME } from './paths.js';
import { UserError } from './errors.js';

/** Hash with CRLF normalized, so a Git line-ending conversion does not count as an edit. */
export function sha256(text) {
  return createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}

/** Relative POSIX paths of every file under `root`. */
export function listFiles(root) {
  const result = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else result.push(relative(root, full).split(sep).join('/'));
    }
  };
  walk(root);
  return result.sort();
}

export function readText(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

export function writeText(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.replace(/\r\n/g, '\n'), 'utf8');
}

export function readManifest(projectRoot) {
  const text = readText(join(projectRoot, MANIFEST_NAME));
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new UserError(`${MANIFEST_NAME} is not valid JSON; fix or remove it first.`);
  }
}
