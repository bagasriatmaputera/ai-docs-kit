# Testing Policy

This project wants useful tests, not ritual tests.
AI agents consider tests for behavior changes, but do not create low-value tests just to satisfy a checklist.

## Default Rule

Create or update focused tests when a change can regress important behavior and the test gives real confidence.
If tests are not added for a behavior change, state the reason briefly in the final response.

## Tests Are Usually Required

Add or update tests for:

- business logic changes
- bug fixes that could regress
- any area listed under `highRiskAreas` in `docs/ai/project-config.md`
- mapping, comparison, parsing, normalization, or status transition logic
- service methods with meaningful branching or edge cases
- return contract, payload, or response-shape changes
- behavior that is hard to verify manually
- logic that can fail silently while the command or request still appears successful

## Tests Are Recommended

Add tests when practical for:

- new service helpers
- validation rules with edge cases
- data transformations
- queue retry, lock, stale recovery, or chunking logic
- integration response handling with known success and failure shapes
- guard clauses that protect important workflow states

## Tests Are Usually Not Needed

Unit tests are usually not needed for:

- docs-only changes
- copy or text changes
- UI-only layout or styling changes
- component catalog markup without behavior changes
- mechanical rename or formatting changes
- read-only investigation tasks

For UI-only changes, responsive QA and browser checks are usually more valuable than unit tests.

## Test Quality Bar

Good tests:

- test public service or controller behavior instead of private implementation details
- assert observable output, persisted state, return payload, or a meaningful side effect
- cover `null`, missing, or empty optional records the code reads (stack-specific notes are under `testingNotes` in `docs/ai/project-config.md`)
- cover the edge case or bug that motivated the change
- use the smallest fixture that proves the behavior
- are stable in local and development environments
- fail before the fix when practical

Avoid tests that:

- only mirror the implementation
- mock so much that no real behavior is exercised
- depend on private methods or incidental branching
- require unrelated external services
- assert broad snapshots without explaining the behavior
- pass even if the user-facing bug still exists

## Scope Discipline

- Prefer narrow unit tests for service logic.
- Add controller or endpoint smoke tests when route or request behavior matters.
- Add broader tests only when the change crosses shared services, permissions, queues, integrations, or database contracts.
- Do not turn a small bug fix into a large test infrastructure project unless the risk justifies it.

## Running Tests

The test commands are `commands.testSingle` (narrowest) and `commands.test` (full suite) in `docs/ai/project-config.md`.
Use the narrowest relevant test first, then broaden when the blast radius is wider.
Environment-specific test procedures belong in `docs/ai/10-runbooks.md`.
