import { parseArgs } from './args.js';
import { change } from './commands/change.js';
import { check } from './commands/check.js';
import { collect } from './commands/collect.js';
import { init } from './commands/init.js';
import { newDomain } from './commands/new-domain.js';
import { prompt, promptNames } from './commands/prompt.js';
import { update } from './commands/update.js';
import { KIT_VERSION } from './paths.js';

const HELP = `ai-docs ${KIT_VERSION}: AI agent guidance (AGENTS.md + docs/ai) for every project

Usage:
  ai-docs init [options]              Ask a few questions and install the guidance
  ai-docs onboard                     Print the prompt that lets your AI agent fill the Pending sections
  ai-docs prompt <name> [options]     Print a ready-to-paste agent prompt (${promptNames().join(', ')})
  ai-docs new-domain <slug> [options] Create docs/ai/domains/<slug>.md and its routing row
  ai-docs change <slug> "Title"       Create a changelog fragment in docs/ai/changes/
  ai-docs check [options]             Validate paths, links, size limits, domain guides, fragments, managed files
  ai-docs update [options]            Bring kit-managed files to this kit version (owned files are never touched)
  ai-docs collect [--write]           Preview, or with --write collect, fragments into docs/ai/changelog.md

Options:
  --dir <path>          Project folder (default: current folder)
  --yes, -y             init: skip questions and use the preset defaults
  --preset <id>         init: codeigniter, laravel, node, python, flutter, generic
  --name <name>         init: project name
  --description <text>  init: one-sentence project description
  --no-claude           init: do not create CLAUDE.md
  --dry-run             init, update: show the plan without writing
  --force               init: re-run on an initialized project; update: also replace locally edited managed files
  --major               update: accept a major kit version
  --domain <slug>       prompt study-domain: the module to study
  --title <text>        new-domain: module name (default: from the slug)
  --route <prefix>      new-domain: route prefix or keyword (default: /<slug>; "" for none)
  --strict              check: warnings also fail
  --json                check: print the result as JSON
  --write               collect: write the changelog and remove the collected fragments
  --help, -h            Show this help
  --version, -v         Show the version
`;

export async function main(argv, io = { log: console.log }) {
  const { positionals, flags } = parseArgs(argv);
  const [command, ...rest] = positionals;

  if (flags.version) {
    io.log(KIT_VERSION);
    return 0;
  }
  if (flags.help || !command || command === 'help') {
    io.log(HELP);
    return 0;
  }

  switch (command) {
    case 'init':
      await init(flags, io);
      return 0;
    case 'onboard':
      prompt('onboard', flags, io);
      return 0;
    case 'prompt':
      prompt(rest[0], { ...flags, domain: flags.domain ?? rest[1] }, io);
      return 0;
    case 'new-domain':
      newDomain(rest[0], flags, io);
      return 0;
    case 'change':
      change(rest[0], rest.slice(1).join(' '), flags, io);
      return 0;
    case 'check':
      return check(flags, io).failed ? 1 : 0;
    case 'update':
      update(flags, io);
      return 0;
    case 'collect':
      collect(flags, io);
      return 0;
    default:
      io.log(`Unknown command "${command}".\n`);
      io.log(HELP);
      return 1;
  }
}
