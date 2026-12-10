/**
 * Replace `{{name}}` placeholders. An unknown placeholder is a template bug, so it throws
 * instead of silently leaving `{{name}}` in a generated file.
 */
export function render(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, name) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) {
      throw new Error(`Unknown template variable {{${name}}}`);
    }
    return String(vars[name]);
  });
}

/**
 * Minimal YAML emitter for the project config: nested objects, scalars, and lists of scalars.
 * Strings are always double-quoted (JSON string syntax is valid YAML).
 */
export function toYaml(value, indent = 0) {
  const pad = ' '.repeat(indent);
  const lines = [];

  for (const [key, item] of Object.entries(value)) {
    if (Array.isArray(item)) {
      if (item.length === 0) {
        lines.push(`${pad}${key}: []`);
      } else {
        lines.push(`${pad}${key}:`);
        for (const entry of item) {
          lines.push(`${pad}  - ${scalar(entry)}`);
        }
      }
    } else if (item !== null && typeof item === 'object') {
      lines.push(`${pad}${key}:`);
      lines.push(toYaml(item, indent + 2));
    } else {
      lines.push(`${pad}${key}: ${scalar(item)}`);
    }
  }

  return lines.join('\n');
}

function scalar(value) {
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (value === null || value === undefined) {
    return '""';
  }
  if (typeof value === 'object') {
    throw new Error('toYaml supports only lists of scalars');
  }
  return JSON.stringify(String(value));
}

/** Render a list as Markdown bullets, or a fallback line when it is empty. */
export function bullets(items, fallback) {
  return items.length ? items.map((item) => `- ${item}`).join('\n') : fallback;
}
