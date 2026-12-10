# Agent Instructions

This block is managed by ai-docs-kit. Project-specific rules belong in the "Project-Specific Rules" section below the end marker.

In this guidance, `<kit>` means the command stored as `kit.command` in `docs/ai/project-config.md` (a pinned `npx --yes github:...#vX.Y.Z` command); for example `<kit> check`. Never run a bare `npx ai-docs`: in a project without the kit installed, npx resolves that name from the public npm registry, which is not this kit.

- Before starting non-trivial code changes, read `docs/ai/00-start-here.md` and use `docs/ai/13-context-budget.md` to choose only the relevant guidance files. Do not read every `docs/ai` file by default.
- Treat a direct implementation request as authorization for the read-only context discovery needed for that task. Infer the owning module from the request, read the smallest matching guidance selected through `docs/ai/00-start-here.md`, inspect the relevant implementation and tests, then continue. Ask for clarification only when the business outcome or scope is materially ambiguous.
- Treat an explicit request to study, learn, or map the context of a module as durable context onboarding. Follow the Context Onboarding rules in `docs/ai/08-knowledge-capture.md`: create the guide with `<kit> new-domain <domain>` (or update the existing `docs/ai/domains/<domain>.md`), fill it from verified code, and do not implement product behavior unless the user also requests it.
- If a change adds or changes business logic, project conventions, integration behavior, or reusable UI patterns, update the relevant `docs/ai` guidance in the same change.
- While investigating code, capture durable project knowledge into `docs/ai` instead of leaving it only in chat (`docs/ai/08-knowledge-capture.md`). Keep every guidance file within the Size Limits defined there.
- Do not create new `docs/ai` files by default; extend existing files unless a topic has clearly outgrown them.
- For meaningful guidance changes, create a unique fragment under `docs/ai/changes/` (`<kit> change <slug> "Title"`) following `docs/ai/12-team-collaboration.md`. Do not edit `docs/ai/changelog.md` on feature branches.
- Improve code quality within task scope when it is safe, following `docs/ai/09-improvement-policy.md`.
- When a working operational procedure is discovered through investigation or trial and error, record it in `docs/ai/10-runbooks.md` or the owning domain guide.
- For behavior changes, bug fixes, workflows, and integration logic, consider tests using `docs/ai/11-testing-policy.md`; do not create tests just to satisfy a checklist.
- Treat `docs/ai` as shared team guidance. Keep device-specific paths, credentials, and personal workflow notes in `docs/ai/local/*.local.md` (`docs/ai/12-team-collaboration.md`).
- Project-specific commands, high-risk areas, protected invariants, commit scope, and report format are defined in `docs/ai/project-config.md`.
- When files are changed, verify them with `docs/ai/07-completion-checklist.md`. Do not stage or commit automatically; leave task changes uncommitted unless the user explicitly asks to commit. In the final response, provide suggested Conventional Commit messages for the task-owned changes and the update report in the configured format.
- Do not copy secrets, tokens, passwords, or private keys from environment files, config files, logs, or external dashboards into guidance, comments, commits, or summaries.
