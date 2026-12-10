import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { UserError } from '../errors.js';
import { readText, writeText } from '../files.js';
import { projectKitCommand } from '../kit-command.js';
import { kitCommand, TEMPLATES_DIR } from '../paths.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ROUTER = 'docs/ai/00-start-here.md';
const DOMAINS_HEADING = /^### Domains[ \t]*$/m;
const NO_DOMAINS_PENDING = /^> Pending: no domain guides yet\..*(?:\r?\n)?/m;

/**
 * Create docs/ai/domains/<slug>.md from the project's domain template and add its routing row.
 * The guide starts unverified (no date in "Last verified"), so `check` keeps flagging it until
 * an agent has studied the module.
 */
export function newDomain(slug, flags = {}, { log = console.log } = {}) {
  if (!slug || !SLUG.test(slug)) {
    throw new UserError('Usage: ai-docs new-domain <slug> [--title "Module name"] [--route /prefix] (slug: lowercase kebab-case)');
  }

  const root = resolve(flags.dir ?? process.cwd());
  if (!existsSync(join(root, 'docs', 'ai'))) {
    throw new UserError(`No docs/ai folder in ${root}. Run \`${kitCommand()} init\` first.`);
  }

  const guidePath = `docs/ai/domains/${slug}.md`;
  if (existsSync(join(root, guidePath))) {
    throw new UserError(`${guidePath} already exists.`);
  }

  const title = (flags.title ?? titleFromSlug(slug)).trim();
  const route = (flags.route ?? `/${slug}`).trim();
  const template = readText(join(root, 'docs/ai/domains/_template.md'))
    ?? readFileSync(join(TEMPLATES_DIR, 'owned/docs/ai/domains/_template.md'), 'utf8');

  const guide = template
    .replace(/\r\n/g, '\n')
    .replace(/^# .*$/m, route ? `# ${title} (\`${route}\`)` : `# ${title}`)
    .replace(/^Copy this file to .*\n\n?/m, '');
  writeText(join(root, guidePath), guide);
  log(`Created ${guidePath}`);

  const row = `- ${title}${route ? `, \`${route}\`` : ''}: \`${guidePath}\`.`;
  const router = readText(join(root, ROUTER));
  const added = router === null ? null : addRoutingRow(router, row);
  if (added === null) {
    log(`Add this routing row to ${ROUTER} yourself (no "### Domains" section found):`);
    log(`  ${row}`);
  } else {
    writeText(join(root, ROUTER), added);
    log(`Added its routing row to ${ROUTER}.`);
  }

  log('');
  log('Next: let your agent study the module and fill the guide:');
  log(`  ${projectKitCommand(root)} prompt study-domain --domain ${slug}`);
  return { path: guidePath, row, routed: added !== null };
}

/** Insert the row as the last bullet of the "### Domains" section; drop the "no domain guides yet" note. */
function addRoutingRow(router, row) {
  const text = router.replace(/\r\n/g, '\n').replace(NO_DOMAINS_PENDING, '');
  const heading = text.match(DOMAINS_HEADING);
  if (!heading) return null;

  const sectionStart = heading.index + heading[0].length;
  const nextHeading = text.slice(sectionStart).search(/^#{1,3} /m);
  const sectionEnd = nextHeading < 0 ? text.length : sectionStart + nextHeading;
  const section = text.slice(sectionStart, sectionEnd).replace(/\s+$/, '');

  const separator = /\n- [^\n]*$/.test(section) ? '\n' : '\n\n';
  const rest = text.slice(sectionEnd).replace(/^\n+/, '');
  return `${text.slice(0, sectionStart)}${section}${separator}${row}\n${rest ? `\n${rest}` : ''}`;
}

function titleFromSlug(slug) {
  return slug.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
}
