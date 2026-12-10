import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { UserError } from '../errors.js';
import { kitCommand } from '../paths.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Create a uniquely named changelog fragment under docs/ai/changes/. */
export function change(slug, title, flags = {}, { log = console.log, now = new Date() } = {}) {
  if (!slug || !SLUG.test(slug)) {
    throw new UserError('Usage: ai-docs change <domain-slug> "Short title" (slug: lowercase letters, digits, and hyphens)');
  }
  if (!title || !title.trim() || /[\r\n]/.test(title)) {
    throw new UserError('The title must be one non-empty line.');
  }

  const root = resolve(flags.dir ?? process.cwd());
  if (!existsSync(join(root, 'docs', 'ai'))) {
    throw new UserError(`No docs/ai folder in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const date = now.toISOString().slice(0, 10);
  const folder = join(root, 'docs', 'ai', 'changes');
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `${date}-${slug}-${randomBytes(4).toString('hex')}.md`);
  writeFileSync(
    file,
    `## ${date} - ${title.trim()}\n\n- TODO: summarize the guidance change and reference its repository paths.\n`,
    { encoding: 'utf8', flag: 'wx' },
  );

  log(`Created ${file}`);
  log('Replace the TODO line with concise bullets before committing.');
  return file;
}
