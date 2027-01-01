# Detailed Local Startup Model Implementation Plan

> **For agentic workers:** Native execution in the current session; implement task-by-task and verify every change before merging.

**Goal:** Replace the neutral first-run sphere with the locally bundled CC0 Gold Wristwatch model.

**Architecture:** Add the exact self-contained GLB to `static/models`, load it through the existing validated model importer, and keep startup loading cancellable. Update E2E and PWA asset tests to verify the local asset and preserve the two existing selectable bangle examples.

**Tech Stack:** SvelteKit 3, Svelte 5, TypeScript, Three.js 0.187, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-detailed-local-startup-model-design.md`

## Global Constraints

- No runtime asset request to Grab3D or other third-party hosts.
- No new dependencies.
- Keep Plain Gold Bangle and Wrapped Gold Bangle unchanged and selectable.
- Do not add the wristwatch as a sample-selector item or My Models entry.
- Keep the original CC0 notice and provenance with the bundled GLB.

## Review Focus

- GitHub Pages `/MeshSpace/` base path must be used for the local model URL.
- Startup fetch/load must be cancelled on teardown or when an imported model supersedes it.
- The GLB must pass the existing importer's external-resource, geometry and texture budgets.
- The watch dial must face the viewer and the full object must be centered/framed at desktop and phone sizes.
- The first-run model must not trigger an OBJ/STL worker or any third-party network request.

---

### Task 1: Bundle and validate the source model

**Files:**
- Create: `static/models/wristwatch.glb`
- Create: `static/models/README.md`
- Create: `static/models/LICENSE-wristwatch.txt`
- Modify: `src/lib/pwa/pwa-assets.test.ts`

- [x] **Step 1: Add the exact source GLB** and provenance/license note.
- [x] **Step 2: Add a regression test** for GLB magic/version/length, 14,822 triangles, five named mesh nodes, three embedded images/textures, and no required extensions.
- [ ] **Step 3: Run the focused asset test** and confirm it passes.

### Task 2: Replace the startup sphere using the validated importer

**Files:**
- Modify: `src/routes/+page.svelte`
- Test: `e2e/workspace.spec.ts`

- [ ] **Step 1: Verify the failing startup E2E test** expects the Gold Wristwatch, five meshes and 14,822 triangles.
- [ ] **Step 2: Load the local asset** at `import.meta.env.BASE_URL + 'models/wristwatch.glb'`; pass its bytes to `loadModelFile` in `src/lib/models/import.ts`.
- [ ] **Step 3: Apply startup orientation/centering** before calling `frameObject`; retain millimetre dimensions and label the model as illustrative CC0 sample content.
- [ ] **Step 4: Cancel loading on teardown or when the user begins importing another model; dispose any result that arrives after cancellation.**
- [ ] **Step 5: Keep the sample selector unchanged** with only Plain Gold Bangle and Wrapped Gold Bangle.
- [ ] **Step 6: Run the focused Playwright startup and selector tests.**

### Task 3: Product decision, documentation and QA

**Files:**
- Create: `docs/decisions/0006-local-cc0-startup-showcase.md`
- Create: `docs/superpowers/specs/2027-01-01-detailed-local-startup-model-design.md`
- Create: `docs/superpowers/plans/2027-01-01-detailed-local-startup-model.md`
- Modify: `docs/decisions/0005-built-in-samples-only.md`
- Modify: `docs/ARCHITECTURE.md`
- Modify: `docs/UI-IMPLEMENTATION-ROADMAP.md`
- Modify: `docs/UI-QUALITY-AUDIT.md`

- [ ] **Step 1: Record ADR 0006** as a narrow exception for one local first-run showcase; preserve the no-catalogue decision.
- [ ] **Step 2: Update architecture and UI docs** to describe the new default and the offline/local asset boundary.
- [ ] **Step 3: Verify no bangle model source changed.**
- [ ] **Step 4: Run formatting, production dependency audit, full Vitest, Svelte/type checks, production build, and Playwright desktop/mobile/Axe suite.**
- [ ] **Step 5: Open PR; merge only after CI passes; verify Pages deployment and repeat the startup smoke test.**
