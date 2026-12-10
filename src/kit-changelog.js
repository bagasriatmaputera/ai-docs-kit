import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT_ROOT } from './paths.js';

/** Compare `MAJOR.MINOR.PATCH` versions: negative, zero, or positive like a sort comparator. */
export function compareVersions(a, b) {
  const [pa, pb] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function majorOf(version) {
  return parse(version)[0];
}

/** Sections of the kit's CHANGELOG.md for versions after `from` up to and including `to`, newest first. */
export function changesBetween(from, to) {
  const text = readFileSync(join(KIT_ROOT, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
  const sections = [];
  const pattern = /^## (\d+\.\d+\.\d+)[^\n]*\n([\s\S]*?)(?=^## \d+\.\d+\.\d+|(?![\s\S]))/gm;
  for (const match of text.matchAll(pattern)) {
    const version = match[1];
    if (compareVersions(version, from) > 0 && compareVersions(version, to) <= 0) {
      sections.push({ version, heading: match[0].split('\n')[0].slice(3), body: match[2].trim() });
    }
  }
  return sections;
}

function parse(version) {
  const match = String(version ?? '').match(/^(\d+)\.(\d+)\.(\d+)/);
  return match ? match.slice(1, 4).map(Number) : [0, 0, 0];
}
