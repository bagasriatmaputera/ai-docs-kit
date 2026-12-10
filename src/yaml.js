/**
 * Parser for the YAML subset used in docs/ai/project-config.md: nested maps by indentation,
 * block lists of scalars (`- item`), flow lists (`[a, b]`), quoted or bare scalars, and comments.
 * Anything outside that subset throws, so a hand-edited config fails loudly instead of being misread.
 */
export function parseYaml(text) {
  const tokens = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const content = stripComment(raw).trimEnd();
    if (content.trim() === '') return;
    if (/^\s*\t/.test(raw)) throw yamlError(index, 'tabs are not allowed for indentation');
    tokens.push({ indent: content.length - content.trimStart().length, text: content.trim(), line: index + 1 });
  });

  if (tokens.length === 0) return {};
  const [value, next] = parseMap(tokens, 0, tokens[0].indent);
  if (next < tokens.length) throw yamlError(tokens[next].line - 1, 'unexpected indentation');
  return value;
}

function parseMap(tokens, start, indent) {
  const map = {};
  let i = start;
  while (i < tokens.length && tokens[i].indent === indent) {
    const token = tokens[i];
    if (token.text.startsWith('- ') || token.text === '-') throw yamlError(token.line - 1, 'list item where a key was expected');
    const match = token.text.match(/^([A-Za-z0-9_.-]+):(?:\s+(.*))?$/);
    if (!match) throw yamlError(token.line - 1, `cannot read "${token.text}"`);
    const [, key, rest] = match;
    i++;

    if (rest !== undefined && rest !== '') {
      map[key] = parseScalar(rest, token.line);
      continue;
    }

    const child = tokens[i];
    if (!child || child.indent < indent || (child.indent === indent && !child.text.startsWith('- '))) {
      map[key] = null;
    } else if (child.text.startsWith('- ')) {
      [map[key], i] = parseList(tokens, i, child.indent);
    } else if (child.indent > indent) {
      [map[key], i] = parseMap(tokens, i, child.indent);
    }
  }
  if (i < tokens.length && tokens[i].indent > indent) throw yamlError(tokens[i].line - 1, 'unexpected indentation');
  return [map, i];
}

function parseList(tokens, start, indent) {
  const list = [];
  let i = start;
  while (i < tokens.length && tokens[i].indent === indent && tokens[i].text.startsWith('- ')) {
    list.push(parseScalar(tokens[i].text.slice(2).trim(), tokens[i].line));
    i++;
  }
  return [list, i];
}

function parseScalar(text, line) {
  if (text.startsWith('[')) {
    if (!text.endsWith(']')) throw yamlError(line - 1, 'unterminated flow list');
    const inner = text.slice(1, -1).trim();
    return inner === '' ? [] : splitTopLevel(inner).map((item) => parseScalar(item.trim(), line));
  }
  if (text === '{}') return {};
  if (text.startsWith('{')) throw yamlError(line - 1, 'flow maps are not supported');
  if (text.startsWith('"')) {
    try {
      return JSON.parse(text);
    } catch {
      throw yamlError(line - 1, `invalid double-quoted string ${text}`);
    }
  }
  if (text.startsWith("'")) {
    if (!text.endsWith("'") || text.length < 2) throw yamlError(line - 1, 'unterminated single-quoted string');
    return text.slice(1, -1).replace(/''/g, "'");
  }
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text === 'null' || text === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  return text;
}

function splitTopLevel(text) {
  const parts = [];
  let quote = null;
  let current = '';
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ',') {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

/** Remove a `#` comment that starts the line or follows whitespace outside quotes. */
function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === '\\' && quote === '"') i++;
      else if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function yamlError(index, message) {
  return new Error(`line ${index + 1}: ${message}`);
}
