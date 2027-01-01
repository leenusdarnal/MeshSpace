# MeshSpace UI implementation roadmap

This roadmap reflects the current sample-only product scope. It is a delivery plan, not a claim that every visual or manual acceptance check has passed.

## Delivery principles

- Preserve the local-first model workflow, IndexedDB library, offline app shell and supported import formats.
- Keep the Explore selector limited to the two existing bangle designs. The one locally bundled CC0 wristwatch is the non-selectable first-run showcase; do not add a public model catalogue or discovery flow.
- Build on SvelteKit 3 / Svelte 5 / TypeScript / Tailwind CSS 4 / Three.js.
- Deliver cohesive, reviewable changes with tests; avoid broad rewrites that combine unrelated risks.
- Prefer native responsive browser evidence over desktop-site-mode captures from a phone.
- Do not mark visual acceptance complete based on a successful build alone.
- Keep the 3D canvas performant; optional sample geometry must remain lazy-loaded.

## Phase 1 — Performance optimization

**Status:** Implementation complete in PR #105; automated verification passed. Lighthouse before/after evidence remains pending because the audit service did not return completed scores. Do not claim a score improvement until that measurement is available.

- Keep Three.js, the model importer, and optional bangle design modules code-split; optional sample geometry remains lazy-loaded.
- Cap the WebGL drawing-buffer pixel ratio by viewport class (mobile 1.25, tablet 1.4, desktop 1.5) and recalculate it when the viewer resizes.
- Render the twelve decorative strands of the Wrapped Gold Bangle as one `InstancedMesh`, preserving their transforms/material and reducing their draw calls from twelve to one.
- Defer the 1.2 MB bundled wristwatch GLB from service-worker installation precache. Cache it on its first successful same-origin fetch and serve the cached copy offline afterward.
- Preserve the local-first workflow, both bangle samples, and the confirmed wristwatch default orientation.
- Verify production dependency audit, unit/type checks, production build, and desktop/mobile/accessibility browser tests.
- Capture comparable mobile and desktop Lighthouse results after deployment. Report Performance, TBT, LCP, CLS, Speed Index, and transfer size against the previous baseline; do not claim a score improvement without those measurements.

## Work packages

### UI-1 — Appearance system

**Priority:** P0

**Scope:** Dark, Light and System choices; local persistence with safe fallback; operating-system preference updates while System is selected; semantic theme coverage; stable dark viewer surface.

**Acceptance:** persistence, OS changes, first paint, contrast, focus, storage fallback and 320/360/390px fit.

**Status:** Implemented in merged PR #93. Automated appearance, persistence, OS preference and responsive checks passed. Broad manual contrast and assistive-technology review remains part of UI-7.

### UI-2 — Built-in sample design experience

**Priority:** P1

**Scope**

- Use the locally bundled CC0 Gold Wristwatch as the non-selectable first-run showcase.
- Keep only the built-in optional sample designs already included in the app.
- Lazy-load optional sample geometry only when a person selects it.
- Clearly distinguish built-in examples from user-imported models and saved entries.
- Keep the Explore panel focused on the sample selector; do not show public model cards, external source directories, downloads, attribution or per-sample offline-save actions.
- Preserve import, file validation and My models workflows.

**Acceptance**

- First-run startup loads the bundled wristwatch from the same origin and makes no third-party model request or public-catalogue request.
- Selecting a built-in example loads the corresponding geometry and updates its selected state.
- Choosing a sample does not write it into My models.
- Imported models continue to save only to IndexedDB.
- Keyboard, responsive and accessibility checks cover the sample selector.

**Status:** Sample-only selector scope remains implemented in PR #97. The first-run model is amended by ADR 0006 to the local CC0 wristwatch; the two selectable bangle samples remain unchanged.

### UI-3 — Public model catalogue and thumbnails

**Status:** Removed from product scope by ADR 0005 (1 January 2027).

Do not reintroduce a public catalogue, third-party source directory, catalogue previews, filters, sorting, model contribution flow or public-preset offline cache without a new explicit product decision.

### UI-4 — Viewer toolbar and mobile tool tray

**Priority:** P1

**Scope:** group camera, model actions and specialist tools; keep Measure and Clip in one predictable mobile tool sheet; maintain 44px touch targets; prevent overlays from obscuring the model.

**Acceptance:** camera/reset/fullscreen/export/measure/clip behavior, no mobile control collisions, keyboard operation and reduced-motion support.

**Status:** Implemented in merged PR #94; responsive assertions and screenshot evidence passed. Manual physical-device acceptance remains open.

### UI-5 — My Models library refinement

**Priority:** P2

**Scope:** distinguish private local models from built-in samples; show file name, format, size and useful status; keep open/remove actions clear; provide empty, loading, quota and recovery states.

**Acceptance:** preserve IndexedDB save/list/open/remove, offline reopen, no upload, touch and keyboard behavior.

**Status:** Refined in the current implementation PR with explicit loading/unavailable states, compact metadata, save dates, opening feedback and two-step deletion. Browser/device acceptance remains in UI-7.

### UI-6 — Motion, polish and accessibility

**Priority:** P2

**Scope:** standardize hover, focus-visible, selected, pressed, disabled, loading and error states; preserve reduced-motion; refine type scale, spacing and copy without adding unnecessary dependencies or decoration.

**Acceptance:** no interaction delayed by animation; automated Axe scan has no serious/critical violations; manual keyboard and screen-reader review recorded.

**Status:** Implementation and automated regression coverage updated in the current UI completion PR. Manual keyboard, screen-reader and contrast review remains in UI-7.

### UI-7 — Visual quality gate and release acceptance

**Priority:** P0 for release completion

**Scope**

- Capture native screenshots at 390×844, 768×900, 1440×1000 and 1728×1100.
- Review default workspace, sample selector, My Models, Inspect, Measure, Clip, import feedback and both themes.
- Keep desktop-site-mode-on-phone evidence separate from native mobile evidence.
- Review POCO X5 Pro / Android 14 / Brave for Android when the physical device is available.
- Record defects, severity, evidence, fix and retest outcome in `UI-QUALITY-AUDIT.md`.
- Verify GitHub Pages deployment under `/MeshSpace`.

**Acceptance**

- No unresolved critical/high visual or interaction defects without explicit acceptance.
- No horizontal overflow at supported breakpoints.
- Key touch targets meet 44px minimum.
- Theme, sample selector, viewer, local library and offline regression tests pass.
- Production build, dependency audit, formatting, type/unit checks, browser tests and accessibility checks pass.
- Physical-device, screen-reader and performance checks are explicitly marked verified or pending—never inferred from CI.

## Suggested implementation order

1. Sample-only scope and regression tests (UI-2) — implemented.
2. My Models refinement (UI-5) — implementation complete in the current PR.
3. Motion and accessibility polish (UI-6) — implementation complete; automated checks pending this PR's CI.
4. Visual, physical-device and release acceptance (UI-7) — live rendered review and manual-device evidence remain for the next session.

## Status tracking

- **Not started:** no implementation work merged.
- **In progress:** implementation is on an active branch/PR.
- **Implemented:** code merged; automated checks pass.
- **Verified:** acceptance evidence has been reviewed and recorded.
- **Deferred:** intentionally postponed with a reason.

Do not mark a work package Verified until the corresponding evidence exists in `UI-QUALITY-AUDIT.md`.
