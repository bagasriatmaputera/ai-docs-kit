#!/usr/bin/env node
import { main } from '../src/cli.js';

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code ?? 0;
  },
  (error) => {
    if (error && error.name === 'UserError') {
      process.stderr.write(`ai-docs: ${error.message}\n`);
    } else {
      process.stderr.write(`ai-docs: unexpected error\n${error?.stack ?? error}\n`);
    }
    process.exitCode = 1;
  },
);
