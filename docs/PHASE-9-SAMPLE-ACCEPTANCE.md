# Phase 9 — Built-in samples and private-model workflow acceptance

**Status:** Core sample-only implementation and automated workflow acceptance are complete. Final rendered visual review of the bangle lighting is being added to the browser evidence; physical-device acceptance remains in Phase 10C.

## Product scope

- **Gold Wristwatch:** bundled local CC0 1.0 GLB; non-selectable startup showcase and canonical reset orientation.
- **Plain Gold Bangle:** optional sample design loaded on demand.
- **Wrapped Gold Bangle:** optional sample design loaded on demand; twelve decorative wrap strands use one instanced mesh.
- **Private models:** user-owned GLB, self-contained GLTF, OBJ and STL files are stored in browser-local IndexedDB, separate from built-in sample designs.
- No public catalogue, third-party source directory, public model binaries, public contribution workflow or cloud model sync.

The startup model provenance and sample-only product boundary are recorded in ADRs [0005](decisions/0005-built-in-samples-only.md) and [0006](decisions/0006-local-cc0-startup-showcase.md).

## Acceptance coverage

- Startup regression checks the bundled Gold Wristwatch loads at the `/MeshSpace/` origin, its WebGL canvas is available, its geometry metadata is expected, and no public model catalogue or third-party model request is made.
- Sample selector regression verifies exactly Plain Gold Bangle and Wrapped Gold Bangle remain selectable and built-in samples do not enter My Models.
- Optional bangle geometry is code-split and loaded on selection rather than downloaded with the initial app shell.
- Wrapped Gold Bangle instancing tests verify all 12 strands, positions, names, material properties and bounds.
- Private model workflows have independent IndexedDB save/list/open/delete, offline reopen, storage failure, stale row and no-upload regression coverage.
- Shared studio lighting was strengthened in PR #111: RoomEnvironment intensity 1.35, balanced hemisphere fill and key/fill/rim sources; no individual sample color/material or mesh geometry is overwritten.

## New rendered sample acceptance captures

The current acceptance branch adds a Playwright test to load both bangle designs in Dark and Light themes at a 390 × 844 native mobile viewport and upload four rendered screenshots as CI artifacts. This proves the sample-selection/render path and provides human-review evidence. It is not an image brightness classifier and does not by itself prove metallic appearance quality.

## Explicitly preserved

- Gold Wristwatch approved default/reset orientation.
- Plain Gold Bangle and Wrapped Gold Bangle model geometry.
- User model privacy and local-only IndexedDB behavior.
- Lazy loading and lightweight startup; no new application runtime dependency.

## Remaining manual acceptance

Review the four rendered sample screenshots for visible gold body and wraps, controlled watch highlights, orientation, framing and contrast. Confirm the same on the physical POCO X5 Pro / Android 14 / Brave for Android when available. Keep UIQ-007 open until the actual rendered sample states are inspected.
