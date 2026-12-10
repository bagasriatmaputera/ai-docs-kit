# Team Collaboration

`docs/ai` is shared team guidance, not one person's private prompt notebook.
It lets different developers and AI sessions work consistently while still allowing local environment differences.

## Guidance Types

Shared project guidance belongs in committed `docs/ai/*` files:

- business rules
- feature maps and domain guides
- coding and UI standards
- testing and improvement policy
- generally valid runbooks
- verified pitfalls and compatibility constraints

Local or personal guidance does not belong in shared docs:

- device-specific paths
- local database credentials
- personal binary paths
- local ports or hostnames that are only true for one developer
- personal prompt habits
- temporary debugging notes

## Local Notes

Use optional local files for machine-specific notes:

```text
docs/ai/local/<developer-or-machine>.local.md
```

These files are ignored by Git through `docs/ai/local/.gitignore`.
They may contain non-secret local workflow notes such as the machine type, the local project path, a CLI binary that differs from the default, a preferred dev server port, or personal output preferences.

They must not contain passwords, API keys, bearer tokens, private keys, service account contents, or production access details.

## Source Of Truth Order

When docs and implementation disagree, resolve in the order listed under `sourceOfTruth` in `docs/ai/project-config.md`. The usual order is:

1. Database migrations and actual schema.
2. Tests covering the behavior.
3. Existing code.
4. `docs/ai/*` guidance.
5. Older changelog entries or notes.

After verification, update the docs if they are stale. The docs are a navigation layer, not a substitute for verification on risky changes.

## Security Hygiene

- Never copy secrets, passwords, tokens, API keys, bearer tokens, private keys, or service account contents into docs, comments, commits, or task summaries.
- When documenting environment behavior, write key names and their purpose only, never values.
- If a secret is accidentally shared outside the local development context, recommend rotation.

## Prompt Style Differences

Different team members prompt AI differently. Project behavior still converges because:

- `AGENTS.md` points every AI session to `docs/ai/00-start-here.md`
- shared project rules are committed
- local notes are separated from shared rules
- the source-of-truth order is explicit
- guidance updates are short, verified, and linked to code or tests

If one developer repeatedly asks for the same personal output pattern, record it in that developer's `docs/ai/local/*.local.md`.
If the whole team wants the pattern, promote it to shared guidance.

## Updating Shared Guidance

When a team member changes durable behavior or discovers reusable knowledge:

- update the relevant shared `docs/ai/*` file in the same change
- keep the entry concise
- include likely files, source-of-truth fields, or tests when useful
- use only current repository paths; label a removed or historical path as such instead of presenting it as current
- add a unique fragment in `docs/ai/changes/` for meaningful guidance changes
- do not encode personal preferences as hard project rules unless the team agrees

## Kit-Managed Files

Some files in `docs/ai` are managed by ai-docs-kit and are listed with `"kind": "managed"` in `.ai-docs.json`. A kit update may replace them.

- Do not put project-specific facts in managed files. Put them in `docs/ai/project-config.md`, the owned files, or a domain guide.
- To improve a managed rule for every project, propose the change to the ai-docs-kit repository instead of editing it locally.
- `<kit>` in this guidance is the pinned command stored as `kit.command` in `docs/ai/project-config.md`; never run a bare `npx ai-docs`.
- `<kit> update` replaces only managed files that are unchanged since the kit wrote them; a locally edited managed file is kept and reported. `<kit> check` warns about such edits.

## Guidance Changelog Workflow

- Keep current domain and rule guidance updated in the same task. Fragments record changes; they do not replace canonical guidance.
- Add one Markdown fragment per meaningful task under `docs/ai/changes/`. Do not edit `docs/ai/changelog.md` or another task's fragment on a feature branch.
- Create a fragment with `<kit> change <domain-slug> "Short title"`. Replace its TODO line with concise bullets describing the change and the relevant repository paths before committing; `<kit> check` fails while a TODO remains. Do not include secrets or local machine details.
- Fragment format: filename `YYYY-MM-DD-<domain-slug>-<8-hex-id>.md`, heading `## YYYY-MM-DD - Short title`, a blank line, then summary bullets. Prefer backticked repository paths over relative links so references stay valid after collection.
- Collection into `docs/ai/changelog.md` is a manual step run by one designated maintainer on an up-to-date integration branch, during a release or weekly integration, with no concurrent edits in that checkout. Feature branches never collect.
- `<kit> collect` previews the pending entries without changing anything. After reviewing the preview, `<kit> collect --write` inserts them newest first below the changelog title, keeps every byte of the older history, and only then removes the exact collected fragments. Commit the changelog and the fragment removals together.
- Each collected entry carries an ID and content digest marker. A rerun after an interruption skips recorded entries and finishes the cleanup; a recorded fragment whose content changed is rejected. Correct collected history with a new fragment.
- Collection holds `docs/ai/.changelog-collect.lock` while it runs. If a crash leaves it behind, confirm no collection is running before deleting it.
- Do not use union merge or discard one side of a changelog conflict.

## Review Heuristic

Before committing guidance, ask:

- Is this true for the whole project or only for my machine?
- Is this verified, or just a guess?
- Will this help a future developer avoid a real mistake?
- Could this expose secrets or private data?
- Does this belong in shared docs, a local note, or a follow-up?
