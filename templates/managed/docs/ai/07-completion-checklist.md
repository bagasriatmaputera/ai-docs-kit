# Completion Checklist

Run the relevant parts of this checklist before ending a non-trivial code task.
Use `docs/ai/13-context-budget.md` to choose fast, standard, or high-risk verification depth.
Do not turn this checklist into a ritual for docs-only, discussion-only, or trivial changes.

Project-specific values referenced below (commands, architecture rules, protected invariants, commit scope, report format, UI QA widths) live in `docs/ai/project-config.md`.

## Scope

- Is the change business logic, UI, integration, background job, schema, or docs only?
- Did the change stay inside the intended scope?
- If the task was UI-only, did business logic remain unchanged?
- If an improvement was made, was it local, low-risk, and inside the task scope?
- If a bigger refactor was found, was it proposed or recorded instead of being done silently?

## Required Docs

- Was the task mode from `docs/ai/13-context-budget.md` applied?
- If code investigation revealed durable project knowledge, was `docs/ai/08-knowledge-capture.md` applied?
- If code quality improvements were considered, was `docs/ai/09-improvement-policy.md` applied?
- If a working command or procedure was discovered, was `docs/ai/10-runbooks.md` (or the owning domain guide) updated?
- If behavior changed or a bug was fixed, was `docs/ai/11-testing-policy.md` applied?
- If business logic changed, was the owning domain guide or `docs/ai/03-business-rules.md` updated?
- If feature ownership became clearer, was the routing table in `docs/ai/00-start-here.md` or `docs/ai/04-feature-map.md` updated?
- Was a unique fragment added in `docs/ai/changes/` for meaningful guidance changes, without editing the central changelog on a feature branch?
- If guidance changed, does `<kit> check` pass (`<kit>` is `kit.command` in `docs/ai/project-config.md`)? It verifies repository paths and links, the Size Limits in `docs/ai/08-knowledge-capture.md`, domain guide headings and `Last verified` dates, and changelog fragments. Fix its errors in the same task.

## Code Quality

- Do the changed files follow `architectureRules` in `docs/ai/project-config.md`?
- Are all `protectedInvariants` in `docs/ai/project-config.md` still preserved?
- Are secrets excluded from docs, comments, test fixtures, and output?
- Did routes, payloads, field names, request keys, and return contracts remain compatible unless intentionally changed?

## Verification

- Did `commands.lint` run for changed files?
- If structure, extracted services, or method signatures changed, did `commands.static` run (when configured)?
- Were tests added or updated if the change touched behavior that can regress?
- Did tests cover `null`, missing, or empty optional records where the code reads them?
- If no tests were added for a behavior change, is the reason clear?
- Did the narrowest relevant tests (`commands.testSingle`) run first?
- Did broader tests (`commands.test`) run if shared behavior changed?
- If `ui.enabled` is true and UI changed, was responsive QA planned or run at every width in `ui.qaWidths`?

## Follow-Up Notes

If a task reveals logic issues outside scope, add them to the task handoff or to the owning domain guide as follow-up findings.

## Commit Suggestion And Final Response

- Do not stage or commit task changes automatically. Creating a commit requires an explicit request from the user in the current task.
- A request to create, list, or suggest commit messages authorizes text output only; it does not authorize `git add`, `git commit`, or changing the index.
- If files were changed, inspect `git status --short` and the task diff after verification, while preserving all pre-existing staged and unstaged changes.
- Leave task changes uncommitted and list suggested Conventional Commit messages for every logical group of task-owned changes. Do not include unrelated pre-existing worktree changes.
- If the user explicitly requests a commit, inspect both the worktree and the staged diff first. Add only task-owned files or hunks, preserve unrelated changes, and verify the resulting commit and worktree afterward.
- If a task-owned file also contains unrelated edits that cannot be separated safely by hunk, leave the mixed file uncommitted, report the conflict, and do not claim the task is fully committed.
- Use a short Conventional Commit message: `<type>(<scope>): <subject>`.
- Do not mention tests in the commit message unless tests were added, updated, or the change is test-only.
- Do not include secrets, private data, or environment-specific values in commit messages.

### Commit Scope

Derive the lowercase kebab-case scope with `commit.scopeStrategy` from `docs/ai/project-config.md`:

- `route-prefix`: the primary stable route prefix registered under `commit.scopeSource`, excluding dynamic placeholders and action or record suffixes. For example, `/orders`, `/orders/create`, and `/orders/{id}` all use `orders`.
- `folder`: the top-level module folder under `commit.scopeSource` that owns the change.
- `package`: the workspace package name that owns the change.
- `manual`: a scope from `commit.scopes`, or no scope when none fits.

When one task intentionally spans several owners, use their closest shared scope. Use `ai` for changes that only touch `docs/ai`. Omit the scope only for a truly repository-wide change.

### Final Report

List all suggested commit messages without implying that commits were created. Follow them with a concise update report in the `report.format` from `docs/ai/project-config.md`. When an explicitly requested commit was created, report its hash and message instead.

Default format (`New Update / Issue / Fixed`):

```text
Suggested commits:
- feat(orders): add status filter to order list
- docs(ai): document order status source of truth

New Update - Order list status filter

Issue: Users could not narrow the order list by status.

Fixed: The list now filters by the stored order status, and the orders guide records the status source of truth.
```

Common prefixes:

- `docs:` documentation or guidance changes
- `fix:` bug fixes
- `feat:` new behavior or feature
- `refactor:` code structure changes without intentional behavior changes
- `test:` test-only changes
- `style:` UI, style, or formatting changes without behavior changes
- `chore:` tooling, config, or maintenance
