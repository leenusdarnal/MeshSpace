# Architecture

## Runtime shape

MeshSpace is a static SvelteKit application. Svelte renders the interface; Three.js owns the WebGL scene, camera, lights, render loop and model loaders. The static adapter emits assets for GitHub Pages.

## Main boundaries

- UI: route components and responsive Tailwind styles.
- 3D runtime: client-side Three.js scene and controls.
- Import boundary: `src/lib/models/import.ts` validates size, extension and GLB structure, blocks external GLTF resource URLs, applies geometry budgets in `resource-budget.ts`, and applies embedded PNG/JPEG texture-header and decoded-memory budgets in `texture-budget.ts` before invoking Three.js loaders. OBJ/STL parsing runs in `model-import.worker.ts` when the Worker API is available; `model-import-worker-core.ts` serializes geometry into transferable typed arrays and transfers worker-owned buffers without an additional full geometry clone. A documented synchronous main-thread fallback is used only when workers are unavailable. The main thread creates the Three.js scene objects, reports import stages and preserves the active scene until the replacement is ready. GLB/GLTF parsing remains on the main thread.
- Model inspection: `src/lib/models/inspect.ts` derives world-space bounds and geometry counts; dimensions remain in scene units.
- Local data: `src/lib/models/library.ts` stores source files in IndexedDB and exposes metadata-only list results. Model bytes remain on the current browser origin/device profile.
- Preset catalog: curated shared assets belong in `static/models/`, indexed by the versioned `static/models/catalog.json` manifest. `scripts/validate-model-catalog.mjs` validates stable IDs, canonical paths, file sizes, required source/creator/licence/attribution data and self-contained GLB headers in CI. `src/lib/models/presets.ts` validates the catalog again at runtime and resolves static asset URLs under the configured SvelteKit base path. Opening a preset downloads the GLB and passes it through the same hardened importer used for local files; it is not copied into the private IndexedDB library unless a future explicit save feature is added. Selected preset attribution and source metadata are shown in the workspace.
- Preset offline storage: `src/lib/models/preset-cache.ts` stores only an explicitly selected preset GLB in the stable `meshspace-preset-assets-v1` Cache Storage namespace. It verifies the catalog byte size, GLB 2.0 header/JSON and self-contained resource metadata before writing. Preset opens read a verified cached copy first, then fall back to network without implicitly saving it. Remove-offline deletes only that preset entry. On a successful catalog refresh, stale keys for presets removed from the reviewed manifest are pruned only from this dedicated namespace. The service worker excludes preset binaries and previews from both app-shell precaching and generic runtime caching; its activation cleanup targets only `meshspace-shell-*`, so the separate preset cache survives shell version changes. Personal uploads remain in IndexedDB.
- Offline delivery: the SvelteKit 3 service worker precaches versioned immutable build files, static assets and prerendered pages. Navigation is network-first with a cached app-shell fallback; same-origin static resources are cache-first.
- PWA metadata: the web manifest and scalable icon are served from `static/` with relative start and scope URLs so the app remains correctly rooted at GitHub Pages `/MeshSpace`.
- Delivery: GitHub Actions builds and publishes the static `build/` output.

## Deployment path

The production build uses `BASE_PATH=/MeshSpace` so generated asset URLs resolve under the GitHub Pages repository path. Local development leaves the base path empty. The static adapter emits `404.html` as the GitHub Pages fallback and `static/.nojekyll` disables Jekyll processing of generated asset directories.

## Failure behavior

Unsupported extensions and files over the limit must be rejected before parsing. Loader failures should be shown to the user without replacing a previously loaded model. IndexedDB failures must not be represented as successful saves. Cache Storage writes are best-effort after a successful network response so quota exhaustion does not break online use. Preset offline-cache failures must be visible and must not be reported as a successful offline save.

## Current limitations

- IndexedDB quota and eviction behavior varies by browser; storage is not a backup and has no cross-device sync.
- No server-side processing or account system.
- Preset catalogue browsing, online selection and explicit per-preset offline saving/removal are implemented in dependent PRs #19 and #20. Only the selected GLB is cached in the dedicated preset namespace; previews are not cached, and model assets are excluded from the shell cache. Browser storage remains evictable and is not a backup.
- Current offline availability begins only after a successful online visit has installed and populated the service-worker cache. The worker caches application assets, not personal imported model files as service-worker assets; personal model bytes remain in IndexedDB.
- External GLTF resources and OBJ/MTL sidecars are intentionally not fetched by the single-file importer.
- No browser automation or full device test suite yet.
