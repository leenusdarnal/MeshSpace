# Architecture

## Runtime shape

MeshSpace is a static SvelteKit application. Svelte renders the interface; Three.js owns the WebGL scene, camera, lights, render loop and model loaders. The static adapter emits assets for GitHub Pages.

## Main boundaries

- UI: route components and responsive Tailwind styles.
- 3D runtime: client-side Three.js scene and controls.
- Import boundary: src/lib/models/import.ts validates size, extension and GLB structure, blocks external GLTF resource URLs, and parses supported formats before the active scene is replaced.
- Model inspection: `src/lib/models/inspect.ts` derives world-space bounds and geometry counts; dimensions remain in scene units.
- Local data: `src/lib/models/library.ts` stores source files in IndexedDB and exposes metadata-only list results. Model bytes remain on the current browser origin/device profile.
- Offline delivery: the SvelteKit 3 service worker precaches versioned immutable build files, static assets and prerendered pages. Navigation is network-first with a cached app-shell fallback; same-origin static resources are cache-first.
- PWA metadata: the web manifest and scalable icon are served from `static/` with relative start and scope URLs so the app remains correctly rooted at GitHub Pages `/MeshSpace`.
- Delivery: GitHub Actions builds and publishes the static `build/` output.

## Deployment path

The production build uses `BASE_PATH=/MeshSpace` so generated asset URLs resolve under the GitHub Pages repository path. Local development leaves the base path empty. The static adapter emits `404.html` as the GitHub Pages fallback and `static/.nojekyll` disables Jekyll processing of generated asset directories.

## Failure behavior

Unsupported extensions and files over the limit must be rejected before parsing. Loader failures should be shown to the user without replacing a previously loaded model. IndexedDB failures must not be represented as successful saves. Cache Storage writes are best-effort after a successful network response so quota exhaustion does not break online use.

## Current limitations

- IndexedDB quota and eviction behavior varies by browser; storage is not a backup and has no cross-device sync.
- No server-side processing or account system.
- Offline availability begins only after a successful online visit has installed and populated the service-worker cache. The worker caches application assets, not imported model files; model bytes remain in IndexedDB.
- External GLTF resources and OBJ/MTL sidecars are intentionally not fetched by the single-file importer.
- No browser automation or full device test suite yet.
