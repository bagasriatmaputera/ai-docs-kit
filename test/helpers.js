import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function tempProject(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ai-docs-kit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

export const silent = { log: () => {} };
