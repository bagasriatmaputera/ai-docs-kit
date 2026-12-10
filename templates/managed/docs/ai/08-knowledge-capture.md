# Knowledge Capture Protocol

This project treats `docs/ai` as a living context pack.
When an AI agent or a developer investigates code, durable understanding is captured here so future work starts with better context and less broad code scanning.

## Capture Goal

Every non-trivial task has two possible outputs:

- code or config changes when requested
- guidance updates when the task reveals reusable project knowledge

The goal is not to document every line of code.
The goal is to preserve facts that reduce future mistakes.

## What Must Be Captured

Add or update guidance when investigation reveals:

- business rules or workflow rules
- source-of-truth fields, tables, status values, or ownership rules
- route, controller, service, model, view, command, or test entry points for a feature
- reusable functions, helpers, services, query builders, permission resolvers, or UI components that future tasks should call instead of duplicating
- integration contracts, payload expectations, locks, retry behavior, chunking, scheduling, or queue recovery behavior
- working operational procedures discovered through trial and error
- reusable UI patterns
- permission or access rules that affect behavior
- recurring pitfalls, naming traps, legacy compatibility constraints, or surprising existing behavior
- test strategy for a feature, or a known narrow test file for a risky area

## What Should Not Be Captured

Do not add:

- secrets, token values, passwords, bearer tokens, private keys, or service account contents
- raw dumps of code
- temporary debugging notes
- guesses that were not verified
- one-off implementation details unlikely to help future tasks
- large prose explanations when a short rule and a file pointer are enough

## Where To Put Knowledge

- Rule, workflow, or entry point owned by one module: that module's guide in `docs/ai/domains/<domain>.md`.
- Business rule that spans several modules: `docs/ai/03-business-rules.md`.
- Feature ownership and entry points for modules without a domain guide: `docs/ai/04-feature-map.md`.
- UI rule or reusable visual pattern: the UI standards guide (`05-ui-standards.md`), when the project has a UI.
- Coding convention: `docs/ai/06-coding-standards.md`.
- Project-wide operational procedure, command, environment workflow, or troubleshooting sequence: `docs/ai/10-runbooks.md`. A procedure that belongs to one module goes in that module's domain guide.
- Durable change record: a unique fragment in `docs/ai/changes/`; see `docs/ai/12-team-collaboration.md`.

Keep routing documents lean:

- `00-start-here.md` and `04-feature-map.md` answer where to look: ownership, entry points, source of truth, and at most one short critical invariant.
- Put detailed workflows, exception matrices, and changing business behavior in a domain guide, not in the maps.
- For high-risk or fast-changing facts, record the verification evidence (code path, migration or schema, or focused test) and a `Last verified` date.

## Size Limits

Large files stop working as targeted reads: agents skim or skip them and fall back to guessing.

| File | Limit |
| --- | --- |
| `docs/ai/00-start-here.md` (router) | 15 KB |
| Other numbered files (`01`–`13`) | 40 KB |
| `docs/ai/domains/*.md` | 30 KB |

The exact values for this project are under `check` in `docs/ai/project-config.md`.

When an update would push a file past its limit, reduce it in the same task instead of only appending:

- move sections owned by one module into `docs/ai/domains/<domain>.md` and leave a one-line pointer
- replace long explanations with a one-line rule plus a file pointer
- remove entries that no longer match the code, after verifying against code, schema, or tests
- when a domain guide itself grows too large, split it by sub-workflow (for example `orders.md` and `orders-refunds.md`) and link both from the router

## Capture Format

Prefer concise entries:

```md
## Domain Or Feature

- Rule: concrete behavior or invariant.
- Source of truth: exact field, table, or service when known.
- Reuse: exact function, service, or helper name and when to call it.
- Do not infer from: misleading fields or labels.
- Likely files: controller, service, model, view, and test pointers.
- Verification: test file, migration, or code path used to confirm.
- Last verified: date (and revision when the rule is high-risk or changes often).
```

Write facts as rules, not essays.
Use file paths instead of copying code.

## During A Task

1. Start from `docs/ai/00-start-here.md`.
2. Read the smallest matching guidance file.
3. Investigate the relevant code.
4. When durable knowledge is found, update the relevant `docs/ai` file in the same change.
5. Add a short, uniquely named fragment in `docs/ai/changes/` for meaningful guidance changes; do not edit the central changelog on feature branches.
6. Before the final response, run `docs/ai/07-completion-checklist.md`.

## Context Onboarding Requests

An explicit request to study, learn, or map the context of a named module is a documentation task with a durable output. Do not stop at a chat summary. The trigger phrases this project accepts are listed under `language.triggers` in `docs/ai/project-config.md` (for example "study module X", "map domain X", "pelajari konteks modul X").

For a non-trivial cohesive module:

1. Trace its routes and its primary controller, service, model, view, command, and test entry points.
2. Verify business rules, permissions, source-of-truth data, lifecycle transitions, integrations, and operational or compatibility risks against current code, migrations, and focused tests.
3. Create the guide with `<kit> new-domain <domain>` (`<kit>` is `kit.command` in `docs/ai/project-config.md`; it copies `docs/ai/domains/_template.md` and adds the routing row to `docs/ai/00-start-here.md`), or update the existing guide. Fill it as the canonical guide, including a `Last verified` date and focused verification pointers.
4. Leave only concise pointers in broad maps or rule files where details would otherwise be duplicated.
5. Record the documentation change as a unique fragment in `docs/ai/changes/`.

For a small module that does not justify a standalone guide, update the most relevant existing guide instead and state which file is canonical. Context onboarding authorizes investigation and guidance updates, not unrelated product-code changes.

## Quality Bar

Captured knowledge should be:

- verified from code, migrations, tests, or explicit user instruction
- short enough to be read quickly
- specific enough to guide future implementation
- stable enough to be useful beyond the current task
