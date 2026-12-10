# AI Start Here

This file is the router for {{projectName}}'s AI guidance. Read it before non-trivial code changes, then read only the files the task needs.
How to use this pack and how deep to read: `docs/ai/13-context-budget.md`. Project-specific values: `docs/ai/project-config.md`.

Keep this file under the router Size Limit: one line per row, no explanations. Details belong in the target file.

## Project Snapshot

- Name: {{projectName}}
- Purpose: {{projectDescription}}
- Stack: {{stackLabel}}
- Main folders:

> Pending: main folders are filled during onboarding (`npx ai-docs onboard`).

## Task Routing Table

Read only the rows that match the task.

### Domains

One row per domain guide: `<module name>, <routes or keywords>: docs/ai/domains/<domain>.md`.

> Pending: no domain guides yet. Rows are added by `npx ai-docs new-domain <name>` when a module is studied (`npx ai-docs prompt study-domain --domain <name>`).

### Topics

- First-time orientation or a broad architecture question: `docs/ai/01-project-overview.md`, then `docs/ai/02-architecture.md`.
- Business rule that spans several modules: `docs/ai/03-business-rules.md`.
- Locating a module without a domain guide: `docs/ai/04-feature-map.md`.
{{uiRoutingRows}}- Code changes and style decisions: `docs/ai/06-coding-standards.md`.
- Completion, verification, commit suggestion, final report: `docs/ai/07-completion-checklist.md`.
- Reusable knowledge discovered while reading code: `docs/ai/08-knowledge-capture.md`.
- Code quality improvement or refactor judgment: `docs/ai/09-improvement-policy.md`.
- Commands, tooling, database inspection, logs, migrations, queues, or local procedures: `docs/ai/10-runbooks.md`.
- Behavior changes, bug fixes, or deciding whether tests are needed: `docs/ai/11-testing-policy.md`.
- Shared guidance vs local notes, source-of-truth order, changelog fragments: `docs/ai/12-team-collaboration.md`.
- Task mode or "what should I read?": `docs/ai/13-context-budget.md`.
