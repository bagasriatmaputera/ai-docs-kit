import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listFiles } from './files.js';

export const CHANGES_DIR = 'docs/ai/changes';
export const FRAGMENT_NAME = /^(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{8}\.md$/;

/**
 * Every fragment in docs/ai/changes with its raw text, normalized body, and validation problems.
 * Shared by `check` (reports problems) and `collect` (refuses to collect while any exist).
 */
export function readFragments(root) {
  const folder = join(root, CHANGES_DIR);
  if (!existsSync(folder)) return [];

  return listFiles(folder)
    .filter((name) => name !== '.gitkeep' && !name.includes('/'))
    .map((name) => {
      const raw = readFileSync(join(folder, name), 'utf8');
      const body = raw.replace(/\r\n/g, '\n').trim();
      return { name, path: `${CHANGES_DIR}/${name}`, raw, body, problems: validateFragment(name, body) };
    });
}

export function validateFragment(name, body) {
  const match = name.match(FRAGMENT_NAME);
  if (!match || Number.isNaN(Date.parse(`${match[1]}T00:00:00Z`))) {
    return ['file name must be YYYY-MM-DD-<slug>-<8-hex-id>.md (create fragments with the kit \`change\` command)'];
  }

  const problems = [];
  if (!new RegExp(`^## ${match[1]} - \\S[^\\n]*\\n\\n- \\S`).test(body)) {
    problems.push(`must start with "## ${match[1]} - Title", a blank line, then "- " bullets`);
  }
  if (/\bTODO\b/.test(body)) {
    problems.push('still contains TODO; replace it with a summary of the change');
  }
  if (/^([<=>])\1{6}/m.test(body)) {
    problems.push('contains merge conflict markers');
  }
  if (body.includes('<!-- ai-change:')) {
    problems.push('contains the reserved <!-- ai-change: marker');
  }
  return problems;
}
