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

The baseline was derived from `src/routes/+page.svelte` and `src/app.css` and supplemented by desktop/mobile screenshots and a rendered text inspection of the deployed Pages build on 31 December 2026. The near-black model silhouette requires controlled reproduction. Light-theme screenshots, tablet rendering, keyboard-only operation, screen-reader behavior, measured contrast and physical-device checks remain outstanding. The hosted browser workflow has now passed its automated desktop, mobile and accessibility tests; this does not replace the outstanding manual visual, keyboard, assistive-technology or physical-device reviews. Several styles are still component-specific rather than a centralized semantic token system; do not claim otherwise.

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

**Status:** Partially adopted.

The local package scripts are mapped and the hosted workflow has been identified. The complete **Verify MeshSpace** workflow passed on PR #81 head `00cd4ef20faa10ee3887ea616403ed26cf1f2afa` in run [52831290526](https://github.com/leenusdarnal/MeshSpace/actions/runs/52831290526) on 31 December 2026. Every job step completed successfully, including production dependency audit, changed-file formatting, catalog validation, unit/type verification, production preview build, desktop/mobile/accessibility browser tests and responsive screenshot upload. Subsequent documentation-only reconciliation commits require their own current-head CI run. The branch-protection required-check configuration is not available through the inspected repository access, so merge requirements remain unverified.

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

ForgeKit adoption remains partial until the active agent host's instruction discovery is verified, responsive and both-theme design reviews are completed, manual keyboard and assistive-technology checks are completed, and the hosted required-check policy is confirmed. Automated desktop/mobile/accessibility browser tests passed on the recorded head, but the remaining visual and manual checks are listed in `DESIGN.md`. Keep the current PR draft while these adoption gaps remain. Do not merge or deploy without the appropriate approval.
