# MeshSpace UI implementation roadmap

This document turns the approved direction in [UI-REDESIGN.md](UI-REDESIGN.md) into implementation-sized work. It is a plan, not a claim that the listed features already exist. Update status only after code is merged and the relevant checks/evidence are available.

## Delivery principles

- Preserve the local-first model workflow, IndexedDB library, preset licensing, offline behaviour and supported formats.
- Build on the existing SvelteKit 3 / Svelte 5 / TypeScript / Tailwind CSS 4 / Three.js stack.
- Deliver cohesive, reviewable changes with tests; avoid broad rewrites that combine unrelated risks.
- Prefer native responsive browser evidence over desktop-site-mode captures from a phone.
- Do not mark visual acceptance complete based on a successful build alone.
- Keep the 3D canvas performant; catalogue previews must not require loading full models.

## Work packages

### UI-1 — Appearance system

**Priority:** P0

**Scope**

- Provide Dark, Light and System choices.
- Persist explicit choices in local browser storage with a safe fallback when storage is unavailable.
- Follow `prefers-color-scheme` while System is selected, including runtime preference changes.
- Apply semantic theme tokens to shell, panels, cards, inputs, tool sheets, status messages, borders, text and focus states.
- Keep the 3D viewport studio background consistent in both app themes unless a separately scoped background feature is approved.

**Acceptance**

- Theme selection survives reload.
- System mode follows OS changes.
- First visit does not flash an incorrect theme unnecessarily.
- Both themes pass contrast and keyboard-focus review.
- Theme selection does not cause horizontal overflow at 320, 360 and 390px.
- E2E tests cover switching, persistence, system mode, early saved-theme initialization, menu keyboard dismissal and storage failure.

**Implementation state:** the Dark / Light / System interaction and OS preference handling are being implemented as a focused appearance-system change. Keep this work in progress until its current-head workflow and rendered-state review pass.

### UI-2 — Preset catalogue redesign

**Priority:** P1

**Scope**

- Replace oversized repetitive catalogue rows with compact responsive cards.
- Show preview, model name, category and concise format/size information.
- Add category filters and deterministic sorting.
- Retain search across name, description and category.
- Provide grid/list density controls where useful.
- Make Open the primary card action; expose offline save/remove and attribution as clear secondary actions.
- Design loading, empty, no-results, offline and failed-preview states.

**Acceptance**

- All 32 existing presets remain discoverable and openable.
- Search, filters and sorting compose correctly.
- Layout is usable at 390/768/1440/1728px without horizontal overflow.
- Keyboard users can operate all controls.
- Offline save/remove semantics and attribution remain intact.
- E2E tests cover filters, sorting, view mode and empty/error states.

**Catalogue action layout:** UIQ-006 is being corrected in PR #95 with a full-width primary action and equal-width, non-wrapping 44px secondary actions. Regression coverage spans 320–1440px.\n\n### UI-3 — Preview thumbnails

**Priority:** P1

**Scope**

- Add lightweight preview images for catalogue models, prioritizing existing curated assets.
- Prefer generated static thumbnails or properly licensed supplied previews; do not render a full Three.js scene per catalogue card.
- Lazy-load below-the-fold images and use category fallbacks.
- Keep previews under an agreed per-image and total catalogue budget.
- Verify asset paths with the GitHub Pages `/MeshSpace` base path.
- Record source and licence details for every non-generated preview asset.

**Acceptance**

- Catalogue remains responsive on mid-range mobile hardware.
- Images do not cause layout shift; dimensions/aspect ratios are reserved.
- Missing previews degrade gracefully.
- Asset validation checks paths, file size and required attribution.
- No external image service is required at runtime.

### UI-4 — Viewer toolbar and mobile tool tray

**Priority:** P1

**Scope**

- Group camera presets separately from model actions and specialist tools.
- Keep high-frequency actions visible and progressively disclose secondary actions.
- Use consistent outline iconography and accessible text labels/names.
- Ensure Measure and Clip panels have a single predictable mobile container and do not overlap.
- Keep controls at least 44px high on touch layouts.
- Clarify export action copy.

**Acceptance**

- Camera, reset, fullscreen, export, measure and clip remain fully functional.
- At 390px, tool panels remain inside the viewer bounds and do not cover essential model controls.
- Only one specialist tool context is active where the UI requires exclusivity.
- Focus order and Escape/keyboard behaviour are tested.
- Reduced-motion mode removes nonessential transitions.
- At 320px, 360px and 390px, camera presets and specialist tools have a clear vertical gap; the orbit hint does not overlap bottom actions.
- The orbit hint is hidden while Measure/Clip controls are active.

**Implementation state:** mobile control spacing and overlap checks are in progress in PR #94.

### UI-5 — My Models library visual refinement

**Priority:** P2

**Scope**

- Distinguish private local models from public presets.
- Show file name, format, size and preview/fallback.
- Clarify local storage and offline availability.
- Make open and remove actions distinct; protect destructive actions from accidental taps.
- Include empty, loading, quota failure and recovery states.

**Acceptance**

- Existing IndexedDB save/list/open/remove behaviour remains unchanged.
- Offline reopen tests continue to pass.
- No model bytes are uploaded or sent to a server.
- Touch and keyboard interaction are verified.

### UI-6 — Motion, polish and accessibility

**Priority:** P2

**Scope**

- Add brief, purposeful transitions for panel changes, cards, menus and mobile tool tray.
- Respect `prefers-reduced-motion`.
- Standardize hover, focus-visible, selected, pressed, disabled, loading and error states.
- Review type scale, spacing, icon alignment and contrast in both themes.
- Remove redundant helper copy and avoid dense promotional content around the workspace.

**Acceptance**

- Reduced-motion setting disables nonessential motion.
- No interaction is delayed by animation.
- WCAG automated checks have no serious/critical violations.
- Manual keyboard and screen-reader review is recorded.
- Visual review covers desktop and native mobile states.

### UI-7 — Visual quality gate and release acceptance

**Priority:** P0 for release completion

**Scope**

- Capture native viewport screenshots at 390×844, 768×900, 1440×1000 and 1728×1100.
- Review default workspace, Explore, My Models, Inspect, Measure, Clip, import feedback and both themes.
- Keep desktop-site-mode-on-phone evidence separate from native mobile evidence.
- Review POCO X5 Pro / Android 14 / Brave for Android where physical device testing is available.
- Record actual defects, severity, evidence, fix PR and retest outcome in `UI-QUALITY-AUDIT.md`.
- Verify GitHub Pages deployment under `/MeshSpace`.

**Acceptance**

- No unresolved critical/high visual or interaction defects without explicit acceptance.
- No horizontal overflow at supported breakpoints.
- Key touch targets meet 44px minimum.
- Theme, catalogue, viewer, local library and offline regression tests pass.
- Production build, dependency audit, formatting, type/unit checks, browser tests and accessibility checks pass.
- Physical-device, screen-reader and performance checks are explicitly marked verified or pending—never inferred from CI.

## Suggested implementation order

1. UI-1 appearance system.
2. UI-2 catalogue structure and interactions.
3. UI-3 preview assets and lazy loading.
4. UI-4 viewer toolbar and mobile tool tray.
5. UI-5 My Models refinement.
6. UI-6 motion and accessibility polish.
7. UI-7 full visual/device acceptance and documentation reconciliation.

Dependencies may justify combining UI-2 and UI-3 into one cohesive PR, but keep theme, catalogue and viewer-control changes independently reviewable where practical.

## Status tracking

Use the following status vocabulary:

- **Not started:** no implementation work merged.
- **In progress:** implementation is on an active branch/PR.
- **Implemented:** code merged; automated checks pass.
- **Verified:** acceptance evidence has been reviewed and recorded.
- **Deferred:** intentionally postponed with a reason.

Do not mark a work package Verified until the corresponding evidence exists in `UI-QUALITY-AUDIT.md`.
