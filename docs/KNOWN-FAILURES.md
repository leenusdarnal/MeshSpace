# Known failures and engineering lessons

This register contains only MeshSpace failures whose trigger and cause have been established from repository evidence. It is not a copy of ForgeKit's incident history, a raw CI log or a substitute for GitHub Issues.

## Recording a lesson

Add an entry only after reproducing or otherwise verifying a meaningful failure and establishing its cause. Record:

- **Trigger:** the change, environment, input or command that exposed the failure.
- **Observed failure:** the exact user-visible or CI symptom and relevant run/commit reference.
- **Established cause:** evidence that distinguishes the cause from a hypothesis.
- **Prevention:** the narrow code, test, configuration or workflow safeguard.
- **Verification:** the exact regression test/check and its result.

Before changing a path, dependency, workflow or behavior with a relevant entry, read that entry and confirm it still applies. If evidence later disproves a lesson, amend or retire it with the reason.

## Verified lessons

### KF-01 — Changed Markdown files must pass Prettier before push

- **Trigger:** draft PR #81, `chore/forgekit-adoption-baseline`, head `1b6551cf4c6ee944c803a39f4092869438738a5f`.
- **Observed failure:** GitHub Actions workflow run [52829053127](https://github.com/leenusdarnal/MeshSpace/actions/runs/52829053127), job `verify`, failed at **Check formatting for changed files**. The formatter identified `docs/FORGEKIT-ADOPTION.md` and `docs/QUALITY-GATES.md`; later validation, build and browser steps were skipped.
- **Established cause:** those two changed Markdown files did not match the repository's Prettier output. The workflow ran `npx prettier --check --ignore-unknown` on changed files and exited with code 1.
- **Prevention:** run the repository's Prettier check on every changed Markdown, CSS, HTML, JavaScript, Svelte, TypeScript, JSON and YAML file before pushing. Format changed files with the repository's pinned Prettier version; do not disable or bypass the check.
- **Verification:** the documentation is being reformatted in this PR update. The correction remains unverified until a new run on the updated PR head passes the formatting step.

## Maintenance

Add a lesson only when the trigger and cause are supported by evidence. Keep it actionable and concise. Record the preventive change and its verification; do not use this file as a chronological log of every transient CI run.
