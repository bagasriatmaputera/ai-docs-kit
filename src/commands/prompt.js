import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { UserError } from '../errors.js';
import { readManifest } from '../files.js';
import { projectKitCommand } from '../kit-command.js';
import { kitCommand, TEMPLATES_DIR } from '../paths.js';
import { render } from '../render.js';

const PROMPTS_DIR = join(TEMPLATES_DIR, 'prompts');

export function promptNames() {
  return readdirSync(PROMPTS_DIR).filter((file) => file.endsWith('.md')).map((file) => basename(file, '.md')).sort();
}

/** Print a ready-to-paste agent prompt, filled with this project's values. */
export function prompt(name, flags = {}, { log = console.log } = {}) {
  const names = promptNames();
  if (!name) {
    throw new UserError(`Name a prompt: ${names.join(', ')}`);
  }
  if (!names.includes(name)) {
    throw new UserError(`Unknown prompt "${name}". Available: ${names.join(', ')}`);
  }

  const root = resolve(flags.dir ?? process.cwd());
  const manifest = readManifest(root);
  if (!manifest) {
    throw new UserError(`No .ai-docs.json in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const domain = flags.domain ?? '';
  if (name === 'study-domain' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(domain)) {
    throw new UserError('study-domain needs --domain <slug> in lowercase kebab-case, for example --domain purchase-order');
  }

  const text = render(readFileSync(join(PROMPTS_DIR, `${name}.md`), 'utf8'), {
    projectName: manifest.answers?.project?.name ?? basename(root),
    domain,
    kitCommand: projectKitCommand(root),
  });
  log(text.trimEnd());
  return text;
}
