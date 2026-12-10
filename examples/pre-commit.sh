#!/bin/sh
# Optional local guard. Install in a project with:
#   cp <path-to-ai-docs-kit>/examples/pre-commit.sh .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
# Runs only when staged files touch the AI guidance. Set AI_DOCS_KIT to a local kit checkout
# (for example D:/Dev/ai-docs-kit) to avoid downloading the kit on every commit.

if ! git diff --cached --name-only | grep -Eq '^(AGENTS\.md|CLAUDE\.md|docs/ai/|\.ai-docs\.json)'; then
  exit 0
fi

if [ -n "$AI_DOCS_KIT" ]; then
  node "$AI_DOCS_KIT/bin/ai-docs.js" check
else
  npx --yes github:bagasriatmaputera/ai-docs-kit#v0.3.0 check
fi
