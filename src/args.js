import { UserError } from './errors.js';

const BOOLEAN_FLAGS = new Set(['yes', 'force', 'dry-run', 'help', 'version', 'no-claude', 'strict', 'json', 'write', 'major']);
const SHORT_FLAGS = { y: 'yes', h: 'help', v: 'version' };

/**
 * Parse `--key value`, `--key=value`, boolean flags, and positionals.
 * Flag names are returned in camelCase (`--dry-run` becomes `dryRun`).
 */
export function parseArgs(argv) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }

    let name = null;
    let value;
    if (arg.startsWith('--')) {
      [name, value] = splitOnce(arg.slice(2), '=');
    } else if (/^-[a-z]$/i.test(arg) && SHORT_FLAGS[arg[1]]) {
      name = SHORT_FLAGS[arg[1]];
    }

    if (name === null) {
      positionals.push(arg);
      continue;
    }

    if (BOOLEAN_FLAGS.has(name)) {
      flags[camel(name)] = value === undefined ? true : value !== 'false';
      continue;
    }

    if (value === undefined) {
      value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new UserError(`Missing value for --${name}`);
      }
      i++;
    }
    flags[camel(name)] = value;
  }

  return { positionals, flags };
}

function splitOnce(text, separator) {
  const index = text.indexOf(separator);
  return index < 0 ? [text, undefined] : [text.slice(0, index), text.slice(index + 1)];
}

function camel(name) {
  return name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
}
