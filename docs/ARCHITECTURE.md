# Architecture

## Runtime shape

MeshSpace is a static SvelteKit application. Svelte renders the interface; Three.js owns the WebGL scene, camera, lights, render loop and model loaders. The static adapter emits assets for GitHub Pages.

## Main boundaries

- UI: route components and responsive Tailwind styles.
- 3D runtime: client-side Three.js scene and controls.
- Import boundary: browser-selected files are size/type checked before loader parsing.
- Local data: browser-local persistence is planned as a separate module; it is not yet part of the active implementation.
- Delivery: GitHub Actions builds and publishes the static `build/` output.

## Deployment path

The production build uses `BASE_PATH=/MeshSpace` so generated asset URLs resolve under the GitHub Pages repository path. Local development leaves the base path empty. The static adapter emits `404.html` as the GitHub Pages fallback and `static/.nojekyll` disables Jekyll processing of generated asset directories.

## Failure behavior

Unsupported extensions and files over the limit must be rejected before parsing. Loader failures should be shown to the user without replacing a previously loaded model. Browser storage failures (when persistence is introduced) must not be represented as successful saves.

## Current limitations

- No multi-model local library yet.
- No server-side processing or account system.
- No complete packaging of external GLTF resources or OBJ/MTL sidecars.
- No browser automation or full device test suite yet.
