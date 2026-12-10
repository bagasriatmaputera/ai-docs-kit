# <Module Name> (`/<route-prefix>`)

Last verified: YYYY-MM-DD.

Copy this file to `docs/ai/domains/<domain>.md`, keep the headings in this order, and delete any section that does not apply. Keep the guide within its Size Limit (`docs/ai/08-knowledge-capture.md`).

## Scope And Ownership

- Canonical scope: what this module covers and what it does not.
- Route registration: where its routes are declared.
- Primary entry points: controllers or handlers, services, models, views.
- Boundaries: adjacent modules and which one owns shared behavior.

## Route Map

- `GET /<route>`: what it shows.
- `POST /<route>/<action>`: what it changes.

## Access And Authorization

- Who can open it, who can perform each action, and where each check is enforced in code.
- Data scope: own records, team, department, company, or all.

## Source Of Truth

- Tables, fields, and status values that define the module's state.
- Reusable services or helpers to call instead of duplicating logic.
- Fields that look authoritative but are not (do not infer from).

## Lifecycle

1. The ordered states and what moves a record from one to the next.

## Invariants

- Rules that must always hold, with the code or test that enforces each.

## Integrations

- External systems, queues, or jobs, with payload and retry expectations.

## Known Risks

- Pitfalls, legacy compatibility constraints, and open follow-ups.

## Focused Verification

- The narrowest tests or commands that prove this module still works.
