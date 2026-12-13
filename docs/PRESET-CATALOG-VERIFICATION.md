# Phase 9 — Preset catalog and browser verification

## Catalog contract (PR #18)

- The public manifest is served from `/models/catalog.json` and has schema version 1.
- Public assets are stored under `static/models/<slug>/`; the initial contract accepts self-contained GLB 2.0 only.
- CI verifies stable unique IDs, required display/source/creator/licence/attribution metadata, HTTPS source URLs, canonical asset paths, exact byte sizes, the 80 MiB limit, GLB 2.0 headers and JSON metadata, and rejects external buffer/image references.
- Human review is still required to establish that the contributor actually has redistribution rights. A syntactically valid licence string does not prove ownership or permission.
- The catalog currently contains zero assets. Do not use a demo or third-party model in production until its exact source and redistribution licence are reviewed.

GitHub Actions run [#49068027540](https://github.com/leenusdarnal/MeshSpace/actions/runs/49068027540) passed the catalog tests and validation, existing unit/type checks, Chromium installation, production build and desktop/mobile/accessibility browser suite for PR #18.

## Preset browser (dependent PR #19)

- Runtime loading validates the schema again and resolves manifest asset paths under SvelteKit's configured base path, including GitHub Pages `/MeshSpace`.
- Catalog search filters model name, description and category.
- A preset download must match the catalog's exact byte size before parsing.
- The downloaded GLB is passed through the existing hardened local importer and its resource checks.
- Opening a preset does not save or upload it; the personal IndexedDB library remains separate.
- The currently selected preset shows creator, licence, attribution and source URL.
- Download cancellation, failed HTTP requests and size mismatches must not replace the active scene.

Unit tests cover catalog schema, duplicate IDs, unsafe asset/source paths, metadata, file-size limits and base-path URL resolution. Browser tests cover the empty catalogue and contribution path, successful preset opening without local-library persistence, and rejection of a size-mismatched download while retaining the current model.

GitHub Actions run [#49069034650](https://github.com/leenusdarnal/MeshSpace/actions/runs/49069034650) passed on PR #19 head `2fef934`: catalog validation passed; 12 unit-test files / 84 tests passed; Svelte/type checks passed; Chromium installation and the production build passed; and the desktop/mobile/accessibility browser suite reported 14 passed and 1 skipped. The skipped case is the existing project-defined mobile-only/desktop-only split, not a failure.

## Explicitly not complete

- No starter model assets are committed until redistribution rights and attribution have been checked individually.
- Presets are online-only in this slice. Do not describe them as available offline.
- Dedicated preset Cache Storage, integrity checks for the cached bytes, interrupted-download recovery, quota handling and app-shell update preservation remain Phase 9C work.
- Visual review of real preset assets and physical Android low-memory testing remain device/manual acceptance work.
