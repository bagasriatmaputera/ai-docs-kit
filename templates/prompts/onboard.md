Study this repository ({{projectName}}) and fill the AI guidance that ai-docs-kit left as "Pending" in `docs/ai`. This is a documentation task: do not change application code.

1. Read `AGENTS.md`, `docs/ai/00-start-here.md`, `docs/ai/08-knowledge-capture.md`, and `docs/ai/project-config.md`.
2. Investigate the repository structure, entry points, routing, data stores, background jobs, and test setup. Verify every fact against code, configuration, migrations, or tests; do not guess.
3. Replace each "> Pending:" block in these files with verified, concise content:
   - `docs/ai/00-start-here.md`: Main folders in the Project Snapshot (keep the file under the router Size Limit).
   - `docs/ai/01-project-overview.md`: users and roles, major modules, external systems.
   - `docs/ai/02-architecture.md`: folder structure, request flow, data stores, background work.
   - `docs/ai/06-coding-standards.md`: naming and placement, database and models, services, controllers or handlers, permissions, tests.
   - `docs/ai/05-ui-standards.md`, if it exists.
4. Check `docs/ai/project-config.md` against the repository: confirm the commands actually run here, the source-of-truth order fits, and the commit scope source exists. Propose corrections to `highRiskAreas` and `protectedInvariants` based on what you found, and list them in your final response for the user to confirm before you write them.
5. Run `commands.test` once if it is safe to do so, and record the result in the "Run The Test Suite" entry of `docs/ai/10-runbooks.md`.
6. Leave "Pending" blocks in `03-business-rules.md` and `04-feature-map.md`; they fill up as modules are studied.
7. Record the work as one fragment: `{{kitCommand}} change ai "Onboard AI guidance"`.
8. Run `{{kitCommand}} check`; fix every error it reports.
9. Finish with `docs/ai/07-completion-checklist.md`: list the files changed, what remains unverified, the suggested commit, and the update report. Do not commit.
