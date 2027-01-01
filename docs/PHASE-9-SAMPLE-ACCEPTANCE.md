# Phase 9 — Built-in samples and private-model workflow acceptance

**Status:** Core sample-only implementation and automated acceptance are complete. Live rendered desktop visual review on 1 January 2027 confirmed both bangle designs are clearly illuminated in Light and Dark appearances; wristwatch highlights remained controlled in the inspected Light state. Physical-device acceptance remains in Phase 10C.

## Product scope

- **Gold Wristwatch:** bundled local CC0 1.0 GLB; non-selectable startup showcase and canonical reset orientation.
- **Plain Gold Bangle:** optional sample design loaded on demand.
- **Wrapped Gold Bangle:** optional sample design loaded on demand; twelve decorative wrap strands are arranged as three strands at each of four wrap stations and use one instanced mesh.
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

The merged PR #112 adds a Playwright test to load both bangle designs in Dark and Light themes at a 390 × 844 viewport and upload four rendered screenshots. Main verification [#53167848368](https://github.com/leenusdarnal/MeshSpace/actions/runs/53167848368) passed with 199 unit tests and 47 browser tests (2 skipped); screenshot artifact [#18413616129](https://github.com/leenusdarnal/MeshSpace/actions/runs/53167848368/artifacts/18413616129). Manual desktop browser inspection also reviewed the actual rendered wristwatch and both bangle models in Light appearance, and both bangles in Dark appearance. Both bangle surfaces were visibly gold, not black; all four wrap stations and their three-strand groups remained distinct. The watch's inspected highlights were controlled. This is a human visual review, not an automated brightness classifier or physical Android GPU test.

## Explicitly preserved

- Gold Wristwatch approved default/reset orientation.
- Plain Gold Bangle and Wrapped Gold Bangle model geometry.
- User model privacy and local-only IndexedDB behavior.
- Lazy loading and lightweight startup; no new application runtime dependency.

## Remaining manual acceptance

Physical Android review remains: confirm the same lighting on POCO X5 Pro / Android 14 / Brave for Android, and check touch/orbit framing. Preserve the approved wristwatch default/reset orientation. The desktop rendered-lighting finding is closed; physical-device acceptance is not.
