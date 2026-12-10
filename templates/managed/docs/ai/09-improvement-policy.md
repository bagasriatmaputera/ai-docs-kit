# Improvement Policy

This project wants AI agents to be capable engineers, not rigid checklist executors.
Guidance protects important behavior while still allowing code quality to improve during normal work.

## Guidance Levels

Not every instruction has the same weight:

- Hard rules: must be followed unless the user explicitly changes the requirement.
- Default standards: guide implementation, but can be adapted when the code context makes another option safer.
- Improvement opportunities: use them proactively when they fit the task scope and reduce risk, duplication, or confusion.

Do not preserve weak existing patterns blindly. Preserve behavior and compatibility, but improve local code quality when the improvement is safe and relevant.

## Default Posture

- Preserve behavior, contracts, permissions, payloads, and user-facing workflows unless the task asks to change them.
- Improve local code quality when the improvement is clearly useful, low-risk, and inside the task scope.
- Record or propose larger refactors instead of doing them silently.
- When existing code conflicts with documented standards, explain the tradeoff and choose the safest path.

## Hard Rules

- Do not expose secrets.
- Do not mix UI-only changes with business logic changes unless explicitly requested.
- Do not change any rule listed under `protectedInvariants` in `docs/ai/project-config.md`.
- Do not break routes, payload fields, permission behavior, or return contracts accidentally.

## Default Standards

- Follow `architectureRules` in `docs/ai/project-config.md` and `docs/ai/06-coding-standards.md`.
- Prefer existing framework and project patterns over new abstractions.
- Add focused tests for meaningful behavior changes.

## Improvement Opportunities

- Reduce duplication.
- Add guard clauses for clearer failure paths.
- Extract small local helpers.
- Improve names for local variables or private methods.
- Simplify confusing branching.
- Add missing narrow tests for behavior being touched.
- Replace fragile assumptions with explicit checks.

## Safe To Do Directly

These are usually allowed when they support the current task:

- Small local refactors in touched files.
- Removing duplication inside a method or nearby private methods.
- Adding a private helper in the same class or module.
- Improving local variable names.
- Adding validation or guard clauses that preserve intended behavior.
- Adding or updating focused tests around the changed behavior.
- Moving repeated UI markup into an existing documented component pattern when the page is already in UI scope.

## Record As Follow-Up

Do not silently perform these unless directly required:

- Cross-module refactors.
- Major service, controller, or model restructuring.
- Database contract changes not required by the task.
- Permission or workflow redesign.
- Large UI rework while working on business logic.
- Business logic fixes discovered during a UI-only task.
- Changing external API payload shapes or response contracts.

## Ask For Explicit Approval

Ask the user before:

- changing business behavior with user impact
- making breaking API, route, payload, or database changes
- changing any area listed under `highRiskAreas` in `docs/ai/project-config.md` beyond what the task requests
- replacing an established architecture pattern across multiple modules
- doing a large refactor where tests may not fully cover the blast radius

## Handling Weak Existing Code

Existing code is important context, but it is not automatically the ideal style.

- Preserve compatibility first.
- Improve locally if the change is small and supports the task.
- Avoid turning the task into an unrelated cleanup project.
- Add a follow-up note when the better fix needs a broader refactor.

## Final Response Expectations

When improvements were made, briefly mention them.
When improvements were intentionally deferred, mention the follow-up risk if it matters.
