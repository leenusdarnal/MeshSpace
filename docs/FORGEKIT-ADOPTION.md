# ForgeKit adoption record

MeshSpace adopts ForgeKit as an adaptable engineering method, not as an application scaffold or a second framework. The canonical source remains the MeshSpace repository; preserve its product requirements, SvelteKit/Three.js stack, local-first data boundary and GitHub Pages delivery model.

Reference: [ForgeKit](https://github.com/leenusdarnal/FORGEKIT), especially its [First Project Workflow](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/FIRST-PROJECT-WORKFLOW.md) and six-control adoption baseline.

## Six-control status

### 1. Project instructions and agent compatibility

**Authority:** `AGENTS.md`.

**Status:** Partially adopted.

A canonical repository instruction file exists and links to the project-owned design specification, quality gates and known-failure register. The active agent host's documented instruction path, precedence and actual discovery have not been independently verified. Do not infer discovery from the presence of `AGENTS.md`.

### 2. Project-owned design guidance

**Authority:** [MeshSpace design specification](../DESIGN.md), linked from `AGENTS.md` and this README.

**Status:** Partially adopted.

A source-grounded design baseline now records the actual workspace hierarchy, typography, observed colours, theme behavior, component patterns, responsive transitions and accessibility conventions. It follows ForgeKit's Agent Design Guide and Project Design Specification Standard without copying ForgeKit's site-specific appearance.

The baseline was derived from `src/routes/+page.svelte` and `src/app.css`, then reviewed against deployed Pages screenshots and a read-only browser session on 31 December 2026. Both the default ring and Tree Oak preset rendered with visible materials in the later controlled review; the earlier near-black silhouette was not reproduced. Desktop light-theme rendering was inspected and restored to dark. The low-contrast preset action defect was corrected in [PR #82](https://github.com/leenusdarnal/MeshSpace/pull/82); its light-theme computed-contrast assertions for Download GLB, Save offline and Remove offline passed in run [#334](https://github.com/leenusdarnal/MeshSpace/actions/runs/52905212147). The follow-up dark-theme and disabled-state assertions passed on PR #82 latest head `e91167baa0b5d5b5cfd734199fcc6468f53b2010` in run [#340](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907149284): 31 browser tests passed and one existing test was skipped. The test measured at least 4.5:1 contrast for all three actions in dark mode and confirmed the disabled Saving… button settles at 0.5 opacity. The keyboard spot-check found visible focus outlines, logical order and no observed focus trap. The automated panel-navigation regression now verifies native Enter and Space activation across Explore, My models and Inspect; PR #81 head `8cc7be40bf0818f994f0902434c7738e91a6131c` passed [run #346](https://github.com/leenusdarnal/MeshSpace/actions/runs/52909624005) with 29 browser tests passed and one existing test skipped. Responsive screenshots from passing hosted workflows were inspected at 390px, 768px, 1440px and 1728px. Expanded checks for all nine documented widths plus a supplementary 1728px wide-screen capture passed in [PR #84 run #339](https://github.com/leenusdarnal/MeshSpace/actions/runs/52906741753). The 11-image artifact was inspected; no visible header or viewport clipping was found. These results do not replace physical-device, full assistive-technology or comprehensive keyboard testing. Several styles are still component-specific rather than a centralized semantic token system; do not claim otherwise.

### 3. Known-failure memory

**Authority:** [Known failures](KNOWN-FAILURES.md).

**Status:** Adopted.

A project-owned register and recording standard exist. The first verified entry records the changed-file Prettier failure on PR #81, its exact workflow runs and the successful current-head regression verification. Do not import ForgeKit incidents as if they occurred in MeshSpace.

### 4. Safe engineering practice

**Authority:** `AGENTS.md`, [Threat model](THREAT-MODEL.md) and [Contributing](../CONTRIBUTING.md).

**Status:** Adopted.

Inspect before editing, preserve existing changes, scope work, test failure paths, review the full diff, protect local model data and report evidence honestly.

### 5. Project quality gates

**Authority:** [Quality gates](QUALITY-GATES.md), `package.json` and the observed GitHub Actions workflow `Verify MeshSpace`.

**Status:** Adopted.

The local package scripts and hosted Verify MeshSpace workflow are mapped. The complete workflow passed on the previous PR #81 documentation head `6e7e38a19c983d4b090e580eb60a6aa668f65c96` in run [#341](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907227791), and the later reconciliation head `3d5375c8b77a8c9a3e32f8015303e107059a0d0d` passed in run [#342](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907967179). Every job stage completed successfully, including dependency audit, changed-file formatting, catalog validation, unit/type verification, production preview build, browser/accessibility tests and responsive screenshot upload.

The active repository ruleset [Protect main](https://github.com/leenusdarnal/MeshSpace/rules/29378472) was inspected on 31 December 2026. It applies to `refs/heads/main`, blocks deletion and non-fast-forward updates, requires pull requests and the `verify` status check, and allows merge, squash and rebase. It does not require an approving review. The ruleset is recorded in [Quality gates](QUALITY-GATES.md).

### 6. Security and supply-chain controls

**Authority:** [Threat model](THREAT-MODEL.md) and [Dependency audit policy](DEPENDENCY-AUDIT.md).

**Status:** Adopted.

Model-file trust boundaries, local data handling and separate production/scheduled dependency audits are documented. Reassess when adding remote model sources, persistence, integrations, dependencies or privileged workflows.

## Operating rules

- MeshSpace remains a general-purpose 3D viewer; domain-specific models are examples, not product identity.
- Keep user-imported model data in the browser unless a separately approved requirement changes that boundary.
- Treat model files and embedded metadata as untrusted input; preserve validation and resource budgets.
- Keep changes bounded and reviewable. Prefer existing docs, tests and workflows over parallel systems.
- Select ForgeKit skills by task trigger. Reading a skill is not evidence that a host loaded or invoked it.
- Never claim CI, browser, device, offline, accessibility or deployment success without the corresponding evidence.

## Completion criteria

ForgeKit adoption remains partial until the active agent host's instruction discovery is verified and full assistive-technology, exhaustive keyboard traversal and physical-device checks are completed. Light-theme action contrast passed in PR #82 run #334; dark-theme and disabled-save coverage passed on PR #82 head `e91167baa0b5d5b5cfd734199fcc6468f53b2010` in run #340. Automated responsive checks and screenshot review passed across all nine documented widths plus the supplementary 1728px capture in PR #84 run #339. The hosted required-check policy is verified and recorded. Automated desktop/mobile/accessibility browser tests, the Enter/Space panel-navigation regression in run #346, and a desktop keyboard spot-check passed; the remaining visual and manual checks are listed in `DESIGN.md`. Keep the PRs draft while these gaps remain. Do not merge or deploy without the appropriate approval.

## Implementation update — 31 December 2026

PRs [#86](https://github.com/leenusdarnal/MeshSpace/pull/86) and [#87](https://github.com/leenusdarnal/MeshSpace/pull/87) are now merged. PR #86 adds mobile touch-emulation coverage for panel navigation, theme switching and the Top camera preset. Its current-head [run #366](https://github.com/leenusdarnal/MeshSpace/actions/runs/52916833326) passed all 17 steps (37 browser tests passed, one skipped). PR #87 adds component-level contrast roles and rendered contrast assertions for saved-library content, Inspector mesh names and bulk actions, and mesh-search placeholder and boundaries. Its current-head [run #373](https://github.com/leenusdarnal/MeshSpace/actions/runs/52935621712) passed all 17 steps (38 browser tests passed).

The latest automated evidence does not complete the manual adoption criteria. Physical-device testing, full assistive-technology/screen-reader review, exhaustive keyboard traversal, browser zoom/enlarged text, a completed Lighthouse audit, and runtime proof that the active host loaded `AGENTS.md` remain unverified. Keep adoption status partial until those checks are performed and recorded. The changes use project-owned semantic classes and scoped styles; they do not introduce a second design system.
