# Detailed Local Startup Model Implementation Plan

> **For agentic workers:** Implement task-by-task and verify every change
> before merging.

**Goal:** Replace the neutral startup sphere with a locally bundled CC0
Gold Wristwatch model.

**Architecture:** Add the self-contained GLB under `static/models`. Load it
through the existing validated importer and keep startup loading cancellable.
Update E2E and PWA asset tests while preserving both selectable bangles.

**Tech Stack:** SvelteKit 3, Svelte 5, TypeScript, Three.js 0.187, Vitest,
Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-detailed-local-startup-model-design.md`

## Global Constraints

- No runtime request to Grab3D or another third-party host.
- No new dependencies.
- Keep Plain Gold Bangle and Wrapped Gold Bangle unchanged.
- Do not add the wristwatch to the sample selector or My Models.
- Preserve the source CC0 notice and provenance.

## Review Focus

- Use the GitHub Pages `/MeshSpace/` base path for the model URL.
- Cancel loading on teardown or when a user begins importing a model.
- Reuse the importer's external-resource, geometry and texture checks.
- Center and orient the watch before framing it on desktop and mobile.
- Do not load a Meshopt decoder for this uncompressed asset.
- Make no runtime request to an external model host.

---

### Task 1: Bundle and validate the source model

**Files:**

- Create: `static/models/wristwatch.glb`
- Create: `static/models/README.md`
- Create: `static/models/LICENSE-wristwatch.txt`
- Modify: `src/lib/pwa/pwa-assets.test.ts`

- [x] **Step 1: Add the original GLB and CC0 provenance note.**
- [x] **Step 2: Test the GLB header, size and embedded metadata.**
- [ ] **Step 3: Run the focused PWA asset test.**

### Task 2: Replace the startup model

**Files:**

- Modify: `src/routes/+page.svelte`
- Modify: `src/lib/models/import.ts`
- Test: `e2e/workspace.spec.ts`

- [ ] **Step 1: Assert the startup model is Gold Wristwatch.**
- [ ] **Step 2: Load the local GLB through `loadModelFile`.**
- [ ] **Step 3: Center and orient the model before camera framing.**
- [ ] **Step 4: Cancel startup loading on teardown or user import.**
- [ ] **Step 5: Keep both existing bangle choices unchanged.**
- [ ] **Step 6: Verify the five meshes and 14,822 triangles in Playwright.**

### Task 3: Docs and release verification

**Files:**

- Create: `docs/decisions/0006-local-cc0-startup-showcase.md`
- Create: `docs/superpowers/specs/2027-01-01-detailed-local-startup-model-design.md`
- Modify: `docs/decisions/0005-built-in-samples-only.md`
- Modify: `docs/ARCHITECTURE.md`
- Modify: `docs/UI-IMPLEMENTATION-ROADMAP.md`
- Modify: `docs/UI-QUALITY-AUDIT.md`

- [ ] **Step 1: Record ADR 0006 without reopening a public catalogue.**
- [ ] **Step 2: Align architecture and UI documents with the new default.**
- [ ] **Step 3: Confirm neither bangle model source file changed.**
- [ ] **Step 4: Run formatting, dependency audit, unit/type checks and build.**
- [ ] **Step 5: Run Playwright desktop, mobile and accessibility tests.**
- [ ] **Step 6: Merge only after CI passes and verify Pages deployment.**

