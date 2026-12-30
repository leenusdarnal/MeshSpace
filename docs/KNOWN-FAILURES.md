# Known failures and engineering lessons

This register contains only MeshSpace failures whose trigger and cause have been established from repository evidence. It is not a copy of ForgeKit's incident history, a raw CI log, or a substitute for GitHub Issues.

## Recording a lesson

Add an entry only after reproducing or otherwise verifying a meaningful failure and establishing its cause. Record:

- **Trigger:** the change, environment, input or command that exposed the failure.
- **Observed failure:** the exact user-visible or CI symptom and relevant run/commit reference.
- **Established cause:** evidence that distinguishes the cause from a hypothesis.
- **Prevention:** the narrow code, test, configuration or workflow safeguard.
- **Verification:** the exact regression test/check and its result.

Before changing a path, dependency, workflow or behavior with a relevant entry, read that entry and confirm it still applies. If evidence later disproves a lesson, amend or retire it with the reason.

## Current register

No verified recurring MeshSpace engineering lesson is recorded in this register yet. Do not infer a root cause from a red CI badge, a single transient failure or an unverified report. Use the relevant GitHub Actions run, logs and reproduction to establish cause before adding an entry.
