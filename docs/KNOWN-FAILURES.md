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
- **Observed failure:** GitHub Actions run [52829053127](https://github.com/leenusdarnal/MeshSpace/actions/runs/52829053127) initially identified `docs/FORGEKIT-ADOPTION.md` and `docs/QUALITY-GATES.md`. After those were corrected, run [52830988271](https://github.com/leenusdarnal/MeshSpace/actions/runs/52830988271) identified `DESIGN.md`; all later validation, build and browser steps were skipped in both runs.
- **Established cause:** the changed Markdown files did not match the repository's Prettier output. The workflow ran `npx prettier --check --ignore-unknown` on changed files and exited with code 1. The latest log isolated `DESIGN.md`; the excess blank line before the final review heading was removed.
- **Prevention:** run the repository's Prettier check on every changed Markdown, CSS, HTML, JavaScript, Svelte, TypeScript, JSON and YAML file before pushing. Format changed files with the repository's pinned Prettier version; do not disable or bypass the check.
- **Verification:** the corrected current PR head `00cd4ef20faa10ee3887ea616403ed26cf1f2afa` passed the complete **Verify MeshSpace** workflow, run [52831290526](https://github.com/leenusdarnal/MeshSpace/actions/runs/52831290526), on 31 December 2026. The changed-file Prettier step and all subsequent steps completed successfully, including unit/type verification, production preview build and desktop/mobile/accessibility browser tests.

## Maintenance

Add a lesson only when the trigger and cause are supported by evidence. Keep it actionable and concise. Record the preventive change and its verification; do not use this file as a chronological log of every transient CI run.

## Model Browser search boundary cascade — 31 December 2026

- **Trigger:** PR #87, library/Inspector contrast follow-up.
- **Observed failure:** the rendered Model Browser search field boundary measured 1.27:1 against its dark input surface, despite a component-scoped border declaration. The utility-class border color won the cascade.
- **Correction:** made the scoped search border declaration explicit with `!important`; retained the >=3:1 rendered boundary assertion and >=4.5:1 placeholder assertion.
- **Verification:** current head `9a99bbb96268b31b16c0442ed3529bf234d19116` passed [Verify MeshSpace run #373](https://github.com/leenusdarnal/MeshSpace/actions/runs/52935621712), all 17 workflow steps and 38 browser tests.
- **Quality-gate treatment:** no assertion threshold or CI check was weakened.
