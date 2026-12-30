# ForgeKit adoption record

MeshSpace adopts ForgeKit as an adaptable engineering method, not as an application scaffold or a second framework. The canonical source remains the MeshSpace repository; preserve its product requirements, SvelteKit/Three.js stack, local-first data boundary and GitHub Pages delivery model.

Reference: [ForgeKit](https://github.com/leenusdarnal/FORGEKIT), especially its First Project Workflow and six-control adoption baseline.

## Six-control status

| Control | MeshSpace authority | Status | Evidence / remaining work |
|---|---|---|---|
| 1. Project instructions and agent compatibility | `AGENTS.md` | **Partially adopted** | A canonical repository instruction file exists and links to ForgeKit guidance. Its presence does not prove discovery by every agent host. Verify the active host's documented instruction path and precedence, then verify discovery in an actual session before claiming compatibility. |
| 2. Project-owned design guidance | Existing UI components and styles; no dedicated project design authority was found in the inspected root/docs paths | **Gap** | Inspect the actual screens, tokens, shared components, responsive states and accessibility behavior. Establish one concise MeshSpace-owned design guide only after that audit; do not copy ForgeKit's site styling or create a competing design system. |
| 3. Known-failure memory | [Known failures](KNOWN-FAILURES.md) | **Adopted — empty baseline** | A project-owned register and recording standard now exist. No incident has been promoted into it without verified trigger and root-cause evidence. |
| 4. Safe engineering practice | `AGENTS.md`, [Threat model](THREAT-MODEL.md), [Contributing](../CONTRIBUTING.md) | **Adopted** | Inspect before editing, preserve existing changes, scope work, test failure paths, review the full diff, protect local model data and report evidence honestly. |
| 5. Project quality gates | [Quality gates](QUALITY-GATES.md), `package.json` | **Adopted — hosted mapping requires confirmation** | Existing test, check, build, format, catalog and browser-test scripts are mapped. Verify actual workflow names, required checks and current PR-head results before claiming hosted CI policy is fully reconciled. |
| 6. Security and supply chain | [Threat model](THREAT-MODEL.md), [Dependency audit policy](DEPENDENCY-AUDIT.md) | **Adopted** | Model-file trust boundaries, local data handling and separate production/scheduled dependency audits are documented. Reassess when adding remote model sources, persistence, integrations, dependencies or privileged workflows. |

## Operating rules

- MeshSpace remains a general-purpose 3D viewer; domain-specific models are examples, not product identity.
- Keep user-imported model data in the browser unless a separately approved requirement changes that boundary.
- Treat model files and embedded metadata as untrusted input; preserve validation and resource budgets.
- Keep changes bounded and reviewable. Prefer existing docs, tests and workflows over parallel systems.
- Select ForgeKit skills by task trigger. Reading a skill is not evidence that a host loaded or invoked it.
- Never claim CI, browser, device, offline, accessibility or deployment success without the corresponding evidence.

## Completion criteria

The adoption is not declared fully complete until the design-guidance gap is resolved through an inspection of the real UI and the active agent host's instruction discovery has been verified. The hosted quality-check mapping must also be reconciled against the actual workflow and branch-protection configuration. Until then, this record is an explicit partial-adoption status, not a certification.
