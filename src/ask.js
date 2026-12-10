import { createInterface } from 'node:readline';

/**
 * Line-based prompter that works for an interactive terminal and for piped input.
 * When input ends, every remaining question takes its default.
 */
export function createAsker({ input = process.stdin, output = process.stdout } = {}) {
  const rl = createInterface({ input, terminal: false });
  const queued = [];
  let waiting = null;
  let closed = false;

  rl.on('line', (line) => {
    if (waiting) {
      const resolve = waiting;
      waiting = null;
      resolve(line);
    } else {
      queued.push(line);
    }
  });
  rl.on('close', () => {
    closed = true;
    if (waiting) {
      const resolve = waiting;
      waiting = null;
      resolve(null);
    }
  });

  function nextLine(prompt) {
    output.write(prompt);
    if (queued.length) return Promise.resolve(queued.shift());
    if (closed) return Promise.resolve(null);
    return new Promise((resolve) => {
      waiting = resolve;
    });
  }

  async function text(question, fallback = '') {
    const hint = fallback ? ` (${fallback})` : '';
    const answer = await nextLine(`? ${question}${hint}: `);
    const trimmed = answer === null ? '' : answer.trim();
    return trimmed === '' ? fallback : trimmed;
  }

  async function confirm(question, fallback = true) {
    const answer = (await text(`${question} [${fallback ? 'Y/n' : 'y/N'}]`, '')).toLowerCase();
    if (answer === '') return fallback;
    return ['y', 'yes', 'ya'].includes(answer);
  }

  async function choice(question, options, fallback) {
    output.write(`? ${question}\n`);
    options.forEach((option, index) => {
      const marker = option.value === fallback ? ' (default)' : '';
      output.write(`  ${index + 1}) ${option.label}${marker}\n`);
    });
    for (;;) {
      const answer = await text('  Choose a number or name', '');
      if (answer === '') return fallback;
      const byNumber = options[Number(answer) - 1];
      const byValue = options.find((option) => option.value === answer);
      if (byNumber || byValue) return (byNumber ?? byValue).value;
      output.write(`  "${answer}" is not one of the options.\n`);
      if (closed && !queued.length) return fallback;
    }
  }

  /** A separated list; "-" clears the default to an empty list. */
  async function list(question, fallback = [], separator = ',') {
    const shown = fallback.join(`${separator} `) || 'none';
    const answer = await text(`${question} [separate with "${separator}", "-" for none]`, shown);
    if (answer === shown) return [...fallback];
    if (answer === '-' || answer === 'none') return [];
    return answer.split(separator).map((item) => item.trim()).filter(Boolean);
  }

  return { text, confirm, choice, list, close: () => rl.close() };
}
