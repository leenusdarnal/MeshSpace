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

The baseline was derived from `src/routes/+page.svelte` and `src/app.css`, then reviewed against deployed Pages screenshots and a read-only browser session on 31 December 2026. Both the default ring and Tree Oak preset rendered with visible materials in the later controlled review; the earlier near-black silhouette was not reproduced. Desktop light-theme rendering was inspected and restored to dark. The low-contrast preset action defect was corrected in [PR #82](https://github.com/leenusdarnal/MeshSpace/pull/82); its light-theme computed-contrast assertions for Download GLB, Save offline and Remove offline passed in run [#334](https://github.com/leenusdarnal/MeshSpace/actions/runs/52905212147). The follow-up dark-theme and disabled-state assertions passed on PR #82 latest head `e91167baa0b5d5b5cfd734199fcc6468f53b2010` in run [#341](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907149284): 31 browser tests passed and one existing test was skipped. The test measured at least 4.5:1 contrast for all three actions in dark mode and confirmed the disabled Saving… button settles at 0.5 opacity. The keyboard spot-check found visible focus outlines, logical order and no observed focus trap. Responsive screenshots from passing hosted workflows were inspected at 390px, 768px, 1440px and 1728px. Expanded checks for all nine documented widths plus a supplementary 1728px wide-screen capture passed in [PR #84 run #337](https://github.com/leenusdarnal/MeshSpace/actions/runs/52906741753). The 11-image artifact was inspected; no visible header or viewport clipping was found. These results do not replace physical-device, full assistive-technology or comprehensive keyboard testing. Several styles are still component-specific rather than a centralized semantic token system; do not claim otherwise.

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

The local package scripts and hosted `Verify MeshSpace` workflow are mapped. The complete workflow passed on the latest PR #81 head `6c03fa62fd40e50fd23222c9096028b14b8cbc4a` in run [#332](https://github.com/leenusdarnal/MeshSpace/actions/runs/52890778104) on 31 December 2026. Every job step completed successfully, including production dependency audit, changed-file formatting, catalog validation, unit/type verification, production preview build, desktop/mobile/accessibility browser tests and responsive screenshot upload. The responsive screenshots were inspected at 390px, 768px, 1440px and 1728px. Additional viewport evidence at all nine documented widths is pending PR #84's current-head verification.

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

ForgeKit adoption remains partial until the active agent host's instruction discovery is verified and full assistive-technology, comprehensive keyboard and physical-device checks are completed. Light-theme action contrast passed in PR #82 run #334; dark-theme and disabled-save coverage passed on the latest PR #82 head in run #341. Automated responsive checks and screenshot review passed across all nine documented widths plus the supplementary 1728px capture in PR #84 run #337. The hosted required-check policy is verified and recorded. Automated desktop/mobile/accessibility browser tests and a desktop keyboard spot-check passed; the remaining visual and manual checks are listed in `DESIGN.md`. Keep the PRs draft while these gaps remain. Do not merge or deploy without the appropriate approval.
