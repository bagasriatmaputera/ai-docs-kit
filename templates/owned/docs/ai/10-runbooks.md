# Operational Runbooks

Project-wide procedures: setup, running the app and tests, migrations, queues, logs, and troubleshooting.
A procedure that belongs to one module goes in that module's domain guide instead. Keep this file within its Size Limit.

Entry format:

```md
## <Procedure or symptom>

- When: the situation or symptom that calls for it.
- Procedure: the commands or steps, with placeholders instead of real IDs or secrets.
- Verification: how to confirm it worked.
- Last verified: YYYY-MM-DD.
```

## Run The Test Suite

- When: verifying a change.
- Procedure: narrowest first with `{{testSingleCommand}}`, then the full suite with `{{testCommand}}`.
- Verification: the command exits with status 0.
- Last verified: {{date}} (from the `{{preset}}` preset; confirm during onboarding).
