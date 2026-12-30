# Quality gates

This document maps ForgeKit's quality-gate method to commands that exist in MeshSpace. It does not replace workflow branch-protection settings. The hosted workflow configuration and required-check policy must be inspected on the current PR before making claims about merge eligibility.

## Baseline checks

Run the following for a normal implementation change:

| Gate | Command | Purpose |
|---|---|---|
| Unit tests | `npm test` | Run Vitest regression tests. |
| Svelte and TypeScript validation | `npm run check` | Synchronize SvelteKit and run svelte-check. |
| Production build | `npm run build` | Verify the static production build. |
| Combined verification | `npm run verify` | Run tests, check and build in sequence. |
| Formatting | `npm run format:check` | Verify Prettier formatting. |

For a clean CI-equivalent install, use `npm ci --no-audit --no-fund` before the applicable checks when a lockfile is present. Do not silently change dependency versions or the lockfile merely to make installation pass.

## Conditional checks

Run these when the changed area requires them:

| Change area | Command / evidence |
|---|---|
| Model catalog or catalog schema | `npm run validate:catalog` and `npm run test:catalog` |
| Browser interactions, responsive UI or accessibility | `npm run test:e2e`; inspect browser results and accessibility assertions. |
| Import formats, parsers, geometry budgets or storage | Targeted importer/library tests plus `npm run verify`; include malformed, boundary and failure-path fixtures. |
| PWA, service worker, offline behavior or GitHub Pages paths | Browser tests for online/offline transitions and a build with the production base path; inspect the deployed Pages result when deployment is in scope. |
| Dependencies or CI workflows | Review dependency paths, action revisions, permissions and workflow logs; apply the policy in [Dependency audit policy](DEPENDENCY-AUDIT.md). |
| Security-sensitive model parsing or storage changes | Revisit [Threat model](THREAT-MODEL.md) and add tests for the affected trust boundary. |

The repository package scripts are the source for command names. Do not invent a check or claim a conditional gate ran unless its output was inspected.

## Dependency audit policy

The required production dependency check and scheduled full-tree check are defined in [Dependency audit policy](DEPENDENCY-AUDIT.md). Preserve that distinction; scheduled diagnostics are not silently promoted to pull-request blockers and required checks must not be weakened to obtain a green result.

## Hosted CI and release evidence

- Inspect the current PR head SHA and the actual GitHub Actions runs before reporting CI status.
- Distinguish local command results from hosted CI results.
- Report failed, skipped, blocked and not-run checks explicitly.
- A successful build does not prove browser, accessibility, offline, physical-device or deployment acceptance.
- When GitHub Pages deployment is in scope, inspect the deployment workflow and Pages environment after the relevant merge. Do not infer deployment success from a passing PR workflow.
- Do not bypass required checks or merge a PR without the applicable owner approval or standing authorization.

## Maintenance

Update this map when package scripts, workflow names, branch protection or release procedures change. Prefer updating an existing gate over adding a duplicate check.
