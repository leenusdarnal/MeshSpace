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

## Preset offline storage (PR #20 — merged and verified)

- **Save offline** is explicit and stores only the selected GLB in `meshspace-preset-assets-v1`; catalog browse and ordinary preset opens do not populate the cache.
- Before writing, the module verifies exact catalog byte size, GLB 2.0 header/JSON metadata and rejects external buffer/image URIs.
- Opening a preset reads and verifies a cached entry first, then falls back to network without implicitly caching. A corrupt saved entry is deleted and a fresh network attempt is made.
- **Remove offline** removes only the selected preset entry. On successful catalog refresh, cache keys for models removed from the reviewed manifest are pruned only within the dedicated preset namespace. Personal uploads remain in IndexedDB.
- The service worker excludes preset model binaries and previews from the app-shell precache and generic runtime cache. The dedicated cache name does not share the `meshspace-shell-` prefix, so app-shell activation cleanup does not remove it.
- Quota failures show actionable guidance. Browser eviction and manual site-data clearing remain possible.
- Previews are online-only; they are not stored as part of the offline preset asset.

Unit tests cover explicit writes, byte/header validation, cache-first reads, no implicit caching, removal isolation, quota failures, corrupt-entry cleanup, stale-catalog pruning and separation from versioned shell caches. Browser acceptance exercises save, network loss, offline reopen and removal; PR #20 was merged after GitHub Actions run [#49070219443](https://github.com/leenusdarnal/MeshSpace/actions/runs/49070219443) passed catalog validation, unit/type checks, Chromium setup, production build and the desktop/mobile/accessibility browser suite.

## Remaining manual/device acceptance

- No starter model assets are committed until redistribution rights and attribution have been checked individually.
- Visual review of real preset assets and physical Android low-memory/PWA testing remain device/manual acceptance work.
