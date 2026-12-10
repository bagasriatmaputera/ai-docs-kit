# Context Budget

This policy keeps AI guidance useful without making every task slow or rigid.
The default is simple: read enough guidance to avoid mistakes, then move to the relevant code.

## How To Use This Pack

1. Read `docs/ai/00-start-here.md` before non-trivial code changes. It is a router, not a syllabus.
2. Choose a task mode below.
3. Use the routing table to jump to the matching domain guide or topic file before searching the whole repository.
4. Verify against code, migrations, and tests when behavior matters.
5. Update the docs when the task changes business rules, standards, integrations, or reusable UI patterns (`docs/ai/08-knowledge-capture.md`).
6. Use `docs/ai/09-improvement-policy.md` to improve code quality without turning every task into a large refactor.
7. Check `docs/ai/10-runbooks.md` before rediscovering commands or procedures.
8. For behavior changes or bug fixes, use `docs/ai/11-testing-policy.md`.
9. Use `docs/ai/12-team-collaboration.md` to separate shared rules from local notes.
10. Before finishing, run the relevant parts of `docs/ai/07-completion-checklist.md`.

Project-specific values (commands, high-risk areas, protected invariants, size limits) are in `docs/ai/project-config.md`.

`<kit>` in this guidance means the pinned command stored as `kit.command` in `docs/ai/project-config.md`. Never run a bare `npx ai-docs`; it is not this kit.

## Core Rule

Do not read every `docs/ai` file by default.
Start with `docs/ai/00-start-here.md`, choose a task mode, then read only the triggered files.

## Direct Implementation Requests

- A user request to change a recognizable route, module, workflow, or file already includes permission for the read-only discovery needed to understand that scope.
- Do not require a separate "study the context first" prompt. Identify the owning module, follow the router, inspect the relevant code and focused tests, and proceed.
- Ask the user only when the desired business outcome, compatibility boundary, or a materially different implementation choice is unresolved.
- Prefer a focused domain guide when one exists. Do not also read the broad feature map and business rules unless the domain guide points there or current code contradicts it.

## Explicit Context Onboarding

- A request such as "study module X", "map domain X", or "pelajari konteks modul X" asks for broader investigation than the minimum discovery used by an implementation task.
- Its required output is durable canonical guidance following `docs/ai/08-knowledge-capture.md`, not only a conversational summary.
- Do not change application behavior during context onboarding unless the user separately asks for implementation.

## Task Modes

### Fast Path

Use for:

- discussion or planning with no code changes
- docs-only edits
- tiny copy or text changes
- mechanical formatting or rename changes
- read-only investigation

Read:

- `docs/ai/00-start-here.md`
- one relevant topic file only if needed

Verification:

- no test command unless behavior changed
- no lint command unless code files changed
- update guidance only if durable knowledge changed

### Standard Path

Use for:

- ordinary code changes
- focused bug fixes
- service, controller, or view changes with limited scope
- local UI changes outside high-risk workflows

Read:

- `docs/ai/00-start-here.md`
- the matching domain guide, or `docs/ai/04-feature-map.md` when no domain guide exists
- the matching policy file from the routing table

Verification:

- `commands.lint` for changed files
- narrow relevant tests when behavior changed
- update docs only for durable rules, procedures, or entry points

### High-Risk Path

Use for:

- anything listed under `highRiskAreas` in `docs/ai/project-config.md`
- permission, security, or schema changes
- queue, integration, external API, retry, lock, chunking, or stale recovery changes
- behavior shared across modules
- changes where silent failure is plausible
- breaking route, payload, database, or return contract changes

Read:

- `docs/ai/00-start-here.md`
- the owning domain guide(s)
- the relevant sections of `docs/ai/03-business-rules.md` and `docs/ai/04-feature-map.md`
- `docs/ai/11-testing-policy.md`
- `docs/ai/10-runbooks.md` when commands, queues, migrations, logs, or database inspection are involved

Verification:

- run lint and static checks for changed files
- run narrow tests first
- broaden tests when shared behavior is touched
- record durable logic or runbook findings
- mention unverified high-risk areas in the final response

## Reading Discipline

- Use `00-start-here` as a router, not a syllabus.
- Prefer targeted searches and focused file reads over broad repository scans.
- Read sections, not entire long files, when a section is enough.
- Do not reread unchanged docs if the needed rule is already known in the current task.
- If a document is stale, verify with code, tests, or schema and update the doc.

## Documentation Update Budget

Update docs when knowledge is durable and reusable.
Do not update docs for:

- temporary debugging notes
- guesses
- one-off local quirks that belong in `docs/ai/local/*.local.md`
- implementation details unlikely to matter later
- tiny changes already obvious from the code

Add a unique fragment in `docs/ai/changes/` for meaningful guidance changes, not for every small wording tweak.

## Expansion Budget

Do not create new `docs/ai` files unless:

- an existing file is past its Size Limit in `docs/ai/08-knowledge-capture.md`
- a module has repeated entries across multiple tasks and deserves a domain guide
- splitting the topic will reduce future reading cost
- the new file gets a clear trigger row in `00-start-here.md`

Prefer updating existing files first:

- one module: `docs/ai/domains/<domain>.md`
- cross-module business logic: `03-business-rules.md`
- feature ownership: `04-feature-map.md`
- standards: `06-coding-standards.md`
- project-wide procedures: `10-runbooks.md`

When splitting, keep a concise index in the original file, move content by domain without changing its meaning, mark historical material clearly, and add the new trigger to `00-start-here.md`. Do not perform a large documentation move inside an unrelated feature task; record it as a follow-up instead.

## Pruning Cadence

Guidance that only grows eventually stops being read. `<kit> check` (also run in CI) catches oversized files, broken pointers, and stale domain guides as they happen. On a regular cadence (monthly or per release), one maintainer also asks an agent (`<kit> prompt prune`) to:

1. merge rules that appear in more than one file into their single canonical location
2. remove rules for code that no longer exists, after verifying against the repository
3. re-verify domain guides whose `Last verified` date is older than `check.staleDays` in `docs/ai/project-config.md`
4. split any file that exceeds its Size Limit

## Checklist Discipline

The completion checklist is a filter. Apply only the bullets relevant to the task mode and changed files.

- Docs-only: no tests or lint, but path and secret sanity checks are useful.
- UI-only: responsive QA matters more than unit tests.
- Business logic: testing policy matters.
- Queue or integration: runbooks and testing policy matter.
- Discussion-only: no checklist execution is needed.

## Escalation

If the process feels heavier than the task, shrink the process and state the reason.
If the risk is higher than the task first appeared, switch to the Standard or High-Risk Path before editing further.
If a referenced code path no longer resolves, do not keep it as an apparently current pointer: replace it with the active path or label it as historical or removed after verification.
