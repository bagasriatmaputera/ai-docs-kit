Study the context of the {{domain}} module in {{projectName}} and create its canonical domain guide. This is a documentation task: do not change application behavior.

1. Read `docs/ai/00-start-here.md` and the Context Onboarding rules in `docs/ai/08-knowledge-capture.md`.
2. Trace the module's routes and its controller or handler, service, model, view, command, and test entry points.
3. Verify its business rules, permissions and data scope, source-of-truth data, lifecycle transitions, integrations, and operational or compatibility risks against current code, migrations, and focused tests.
4. If `docs/ai/domains/{{domain}}.md` does not exist yet, create it with `{{kitCommand}} new-domain {{domain}} --title "<Module name>" --route "<route prefix>"`; this also adds its routing row to `docs/ai/00-start-here.md`. Fill every section from verified facts, delete sections that do not apply, and set `Last verified` to today's date. Stay within the domain Size Limit.
5. Replace any detailed entry for this module in `03-business-rules.md` or `04-feature-map.md` with a one-line pointer to the guide.
6. Record the change: `{{kitCommand}} change {{domain}} "Add {{domain}} domain guide"`.
7. Run `{{kitCommand}} check`; fix every error it reports for the files you changed.
8. Finish with `docs/ai/07-completion-checklist.md`: report open questions or unverified rules, the suggested commit, and the update report. Do not commit.
