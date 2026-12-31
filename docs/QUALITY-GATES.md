# Quality gates

This document maps ForgeKit's quality-gate method to commands and hosted checks that exist in MeshSpace. It does not replace workflow branch-protection settings.

## Local baseline checks

Run these for a normal implementation change:

- `npm test` runs the Vitest regression tests.
- `npm run check` synchronizes SvelteKit and runs Svelte/TypeScript validation.
- `npm run build` verifies the static production build.
- `npm run verify` runs tests, check and build in sequence.
- `npm run format:check` checks Prettier formatting across the repository.

For a clean CI-equivalent install, use `npm ci --no-audit --no-fund` when a lockfile is present. Do not silently change dependency versions or the lockfile merely to make installation pass.

## Conditional checks

Run these when the changed area requires them:

- **Model catalog or catalog schema:** `npm run validate:catalog` and `npm run test:catalog`.
- **Browser interactions, responsive UI or accessibility:** `npm run test:e2e`; inspect browser results and accessibility assertions.
- **Import formats, parsers, geometry budgets or storage:** run targeted importer/library tests plus `npm run verify`, including malformed, boundary and failure-path fixtures.
- **PWA, service worker, offline behavior or GitHub Pages paths:** test online/offline transitions and build with the production base path; inspect the deployed Pages result when deployment is in scope.
- **Dependencies or CI workflows:** review dependency paths, action revisions, permissions and workflow logs; apply [Dependency audit policy](DEPENDENCY-AUDIT.md).
- **Security-sensitive model parsing or storage:** revisit [Threat model](THREAT-MODEL.md) and add tests for the affected trust boundary.

The package scripts are the source for command names. Do not invent checks or claim a conditional gate ran unless its output was inspected.

## Hosted CI

The observed pull-request workflow is **Verify MeshSpace**. Its recorded job includes:

- dependency installation and production dependency audit;
- installation of the pinned Meshopt test encoder;
- Prettier validation of changed files;
- model fixture preparation and curated catalog validation;
- unit tests and Svelte/TypeScript verification;
- Chromium installation and a GitHub Pages production preview;
- desktop, mobile and accessibility browser tests;
- responsive acceptance screenshot upload.

PR #81's documentation and keyboard regression head `8cc7be40bf0818f994f0902434c7738e91a6131c` passed Verify MeshSpace in [run #346](https://github.com/leenusdarnal/MeshSpace/actions/runs/52909624005): all 17 workflow steps succeeded, 29 browser tests passed and one existing test was skipped. The automated keyboard regression verifies Enter/Space activation for the three workspace panel buttons. This documentation sync will receive its own required-check run. The PR #82 dark-theme/disabled-state test passed in run [#340](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907149284), and the PR #84 responsive suite passed in run [#339](https://github.com/leenusdarnal/MeshSpace/actions/runs/52906741753). The earlier formatting failures and their resolution are recorded in [Known failures](KNOWN-FAILURES.md).

The active repository ruleset [Protect main](https://github.com/leenusdarnal/MeshSpace/rules/29378472) was inspected on 31 December 2026. It applies to `refs/heads/main`, blocks branch deletion and non-fast-forward updates, requires pull requests and requires the `verify` status check (GitHub Actions integration ID 15368). Strict up-to-date status checks are disabled. The ruleset allows merge, squash and rebase; it does not require an approving review or code-owner approval. Keep the workflow's required status context aligned with `verify` if the workflow/job name changes.

## Dependency audit policy

The required production dependency check and scheduled full-tree check are defined in [Dependency audit policy](DEPENDENCY-AUDIT.md). Preserve that distinction; scheduled diagnostics are not silently promoted to pull-request blockers and required checks must not be weakened to obtain a green result.

## Hosted CI and release evidence

- Inspect the current PR head SHA and actual GitHub Actions runs before reporting CI status.
- Distinguish local command results from hosted CI results.
- Report failed, skipped, blocked and not-run checks explicitly.
- A successful build does not prove browser, accessibility, offline, physical-device or deployment acceptance.
- When GitHub Pages deployment is in scope, inspect the deployment workflow and Pages environment after the relevant merge. Do not infer deployment success from a passing PR workflow.
- Do not bypass required checks or merge a PR without the applicable owner approval or standing authorization.

## Maintenance

Update this map when package scripts, workflow names, branch protection or release procedures change. Prefer updating an existing gate over adding a duplicate check.

## Latest implementation verification — 31 December 2026

- PR #86 mobile touch-emulation current head passed [run #366](https://github.com/leenusdarnal/MeshSpace/actions/runs/52916833326): all 17 workflow steps, 37 browser tests passed and one skipped.
- PR #87 library/Inspector contrast current head passed [run #373](https://github.com/leenusdarnal/MeshSpace/actions/runs/52935621712): all 17 workflow steps, 38 browser tests passed. Text/placeholder assertions require >=4.5:1; control-boundary assertions require >=3:1.
- PR #87 merged as `44bf4c2f9b7599010951bdf0765095e2ddb51268`; PR #86 merged as `87f7044b985417a53b8d1cea763efd711031b660`.

A green hosted workflow verifies the automated acceptance suite only. It does not certify physical-device behavior, complete screen-reader support, every keyboard path, zoom/enlarged text or Lighthouse performance.
