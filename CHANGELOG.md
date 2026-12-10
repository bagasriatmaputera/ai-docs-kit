# Changelog

Versions follow semver for the templates as well as the CLI:

- patch: wording fixes in managed templates; safe to update automatically
- minor: new rules, prompts, presets, or commands
- major: changed file layout or config fields that need a migration

## 0.3.1 - 2026-12-10

- Fix: guidance and CLI output no longer tell anyone to run a bare `npx ai-docs <command>`. In a project without the kit installed, npx resolves that name from the public npm registry, which is not this kit.
- New config field `kit.command`, the pinned command that runs the kit (default `npx --yes github:bagasriatmaputera/ai-docs-kit#v<version>`). Managed and owned guidance refer to it as `<kit>`; prompts and CLI messages print the project's actual command.
- `update` moves a pinned `kit.command` tag forward, adds `kit.command` to a project-config that lacks it, and leaves a customized command alone with a notice. This is the only edit `update` makes to project-config.md.
- `package.json` records the kit source as `kitSource`.

## 0.3.0 - 2026-12-10

- New `update` command: replaces only managed files unchanged since the kit wrote them, keeps locally edited ones (unless `--force`), replaces the AGENTS.md managed block while keeping project rules, creates owned templates new in this version without recreating deleted ones, reports obsolete managed files and config keys the project has not set, and prints these release notes. Refuses a project on a newer kit, and a major upgrade without `--major`.
- New `collect` command, ported from the csa-dev collector: preview by default; `--write` inserts entries newest first with id + digest markers, keeps old history byte for byte, writes atomically, removes only the exact collected fragments, holds a lock, and is safe to rerun after an interruption.
- New `new-domain` command: creates `docs/ai/domains/<slug>.md` from the project's template and adds its routing row to `00-start-here.md`.
- Fragment validation is shared by `check` and `collect`, and now also rejects conflict markers and the reserved collection marker.
- Managed `08`, `12`, the AGENTS block, the router, and the study-domain prompt describe `new-domain`, `update`, and `collect`.

## 0.2.0 - 2026-12-10

- New `check` command: backticked repository paths and relative links, Size Limits (router, numbered files, domain guides), domain guide `Last verified` and required headings, changelog fragment names and TODOs, and local edits to kit-managed content (CRLF-insensitive). Errors fail; `--strict` also fails on warnings; `--json` for tooling.
- `check` reads `docs/ai/project-config.md` (YAML subset parser) and falls back to preset defaults with a note when the config is missing or unreadable.
- New config field `check.domainRequiredHeadings`.
- Managed `07`, `12`, `13` and the prompts now point to `npx ai-docs check`; `08` no longer references the optional UI guide as a path.
- CI examples for GitHub Actions and GitLab, plus an optional pre-commit hook, in `examples/`.

## 0.1.0 - 2026-12-10

- Managed policy templates `07`, `08`, `09`, `11`, `12`, `13` extracted from the csa-dev guidance and made project-neutral; project values now come from `docs/ai/project-config.md`.
- Added Size Limits (08) and Pruning Cadence (13).
- AGENTS.md split into a kit-managed block between markers and an owned "Project-Specific Rules" section.
- Owned skeletons for `00`–`06`, `10`, `project-config.md`, `changelog.md`, and `domains/_template.md`.
- Presets: codeigniter, laravel, node, python, flutter, generic.
- Commands: `init`, `onboard`, `prompt` (onboard, study-domain, prune), `change`.
