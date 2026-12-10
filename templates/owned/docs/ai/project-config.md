# Project Config

Project-specific values that the kit-managed guidance (`07`, `08`, `09`, `11`, `12`, `13`) refers to.
This file belongs to {{projectName}}: edit it freely; kit updates never overwrite it. It is the source of truth for these values; `.ai-docs.json` only records the answers given at init.

```yaml
{{projectConfigYaml}}
```

## Field Reference

- `kit.command`: the pinned command that runs ai-docs-kit; the guidance writes it as `<kit>` (for example `<kit> check`). `<kit> update` moves its version tag forward. Never replace it with a bare `npx ai-docs`, which resolves to an unrelated npm package.
- `sourceOfTruth`: resolution order when docs and implementation disagree.
- `commands.lint` / `commands.static` / `commands.test` / `commands.testSingle`: verification commands. `{files}` and `{file}` are placeholders for the changed files or one test file. An empty value means the step does not apply.
- `architectureRules`: short coding rules every change follows (expanded in `06-coding-standards.md`).
- `highRiskAreas`: areas that trigger the High-Risk Path, require tests, and need approval for unrequested changes.
- `protectedInvariants`: rules no task may change without explicit user approval.
- `testingNotes`: stack-specific edge cases tests must cover.
- `ui.enabled` / `ui.qaWidths`: whether responsive QA applies, and at which widths.
- `commit.scopeStrategy`: `route-prefix`, `folder`, `package`, or `manual`; `commit.scopeSource` is where routes or modules are declared; `commit.scopes` lists allowed scopes for `manual`.
- `report.format`: the update report that follows the suggested commits.
- `language.docs` / `language.triggers`: language of the guidance, and languages accepted for trigger phrases.
- `check`: settings for the kit's `check` command: `pathRoots` and `extensions` decide which backticked paths are verified; `routerMaxKB`, `maxFileKB`, and `domainMaxKB` are the Size Limits; `staleDays` is when a domain guide's `Last verified` date becomes stale; `domainRequiredHeadings` are the headings every domain guide must keep.
