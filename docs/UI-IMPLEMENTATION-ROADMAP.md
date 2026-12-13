# MeshSpace UI implementation roadmap

This roadmap turns the visual direction into implementation-sized deliverables. It is subordinate to the product constraints in [UI-REDESIGN.md](./UI-REDESIGN.md); the evidence log lives in [UI-QUALITY-AUDIT.md](./UI-QUALITY-AUDIT.md).

## Guardrails

- Keep MeshSpace general-purpose and model-agnostic.
- Preserve SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js.
- Personal model files remain local to the browser; no account backend or upload endpoint.
- Preserve import safety, supported formats, catalogue licensing/attribution and offline-cache boundaries.
- Build in small reviewable slices with tests; do not mark work complete until its acceptance checks pass.

## Work packages

### UI-01 — Appearance system (P0)
- [ ] Implement Light, Dark and System choices.
- [ ] Persist explicit user selection locally; System follows `prefers-color-scheme`.
- [ ] Apply theme tokens consistently to shell, header, panels, catalogue, forms, feedback and inspector.
- [ ] Keep the 3D studio backdrop dark initially in both themes.
- [ ] Test initial load, switching, reload persistence, system preference changes and storage-unavailable fallback.
- [ ] Review contrast, focus, hover, disabled, selected, loading, empty and error states in both themes.

**Acceptance:** all three choices behave as specified; no hydration/flash regression; preference remains local; automated and manual contrast/state checks pass.

### UI-02 — Preset catalogue (P1)
- [ ] Replace tall repetitive preset cards with compact thumbnail-led cards.
- [ ] Add category filter and sorting without regressing search by name, description and category.
- [ ] Provide responsive grid and optional list presentation.
- [ ] Keep Open preset and Save offline / Remove offline actions distinct and understandable.
- [ ] Display name/category and useful format/licence metadata without visual clutter.
- [ ] Preserve all 32 preset entries, attribution and GitHub Pages asset paths.

**Acceptance:** all 32 presets remain discoverable and openable; filters/sorting/search compose correctly; offline actions remain accurate; mobile catalogue browsing is materially shorter and usable.

### UI-03 — Viewer toolbar and tool tray (P1)
- [ ] Separate camera/view controls from model tools and export actions.
- [ ] Reduce competing overlays around the canvas.
- [ ] Keep a single predictable collapsible mobile tool tray for measurement/clipping controls.
- [ ] Preserve keyboard operation, focus order, accessible names and touch target sizes.
- [ ] Ensure opening one tool does not leave another conflicting panel active.

**Acceptance:** viewer remains dominant at 390/768/1440/1728; no overlapping controls; measure/clip workflows pass existing and added E2E tests.

### UI-04 — Mobile header and navigation (P1)
- [ ] Keep brand, offline status, theme and import actions legible without wrapping/overflow.
- [ ] Retain stable Explore / My models / Inspect navigation.
- [ ] Keep panel navigation reachable without unnecessarily shrinking the viewport.
- [ ] Validate native mobile widths separately from desktop-site mode.

**Acceptance:** no horizontal overflow; primary actions remain reachable at 320–430px widths; touch targets and accessible labels pass.

### UI-05 — My Models library (P2)
- [ ] Use consistent rows/cards with filename, format and file size where available.
- [ ] Clarify local-only storage and distinguish private files from public presets.
- [ ] Improve open/remove affordances and empty/loading/error states.
- [ ] Preserve IndexedDB save/reopen/remove and offline behavior.

**Acceptance:** local-library tests pass; personal bytes are not uploaded; library remains usable offline.

### UI-06 — Motion and interaction polish (P2)
- [ ] Add short purposeful panel, filter and disclosure transitions.
- [ ] Respect `prefers-reduced-motion` throughout.
- [ ] Avoid decorative animation that competes with model inspection or harms frame pacing.

**Acceptance:** interactions remain responsive on mobile; reduced-motion users receive equivalent functionality; no performance regression.

### UI-07 — Visual and accessibility acceptance (P0 gate)
- [ ] Capture the matrix in UI-QUALITY-AUDIT.md at 390/768/1440/1728.
- [ ] Review catalogue, library, inspector, themes and active tool states.
- [ ] Record actual measurements and defects rather than estimating from source.
- [ ] Run CI, production build, browser and automated accessibility tests.
- [ ] Perform manual keyboard, screen-reader, contrast and focus review.
- [ ] Record physical POCO X5 Pro / Android 14 / Brave checks and remaining limitations.

**Acceptance:** evidence log is updated; critical/high issues are fixed or explicitly accepted; deployment is checked before Phase 10C is closed.

## Current execution note

PR #72 is the current implementation slice for the first appearance toggle and narrow-header refinements. The PR adds a persistent Light/Dark toggle and a browser regression for theme switching, reload persistence and 390px header overflow. System mode and full component-level light-theme coverage are still outstanding and must be handled before UI-01 is considered complete.
