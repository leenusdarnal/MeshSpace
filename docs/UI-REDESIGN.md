# MeshSpace workspace UI redesign


## Intent

Make the browser-based 3D viewer feel like a focused, approachable studio on desktop and mobile. Opening and inspecting a model is the primary task, so the canvas is the visual anchor and secondary tasks are progressively disclosed.

## Confirmed product constraints

- MeshSpace remains a general-purpose, model-agnostic 3D viewer.
- SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js remain the approved stack.
- Personal model files remain in the browser; no upload endpoint or account backend is introduced.
- Import formats, size limits, viewer tools, measurement/clipping behavior, offline boundaries and catalog licensing remain unchanged.

## Design decision

Use a dark graphite studio with restrained violet action accents and cyan privacy/readiness signals.
- Stable page title; active model name in the viewer titlebar.
- Larger viewport and a contextual Explore / My models / Inspect rail.
- The same three-way panel switcher sits below the canvas on mobile.
- Key actions and panel controls retain at least 44px hit height.
- Remove repeated quick-tips/promotional content; retain useful formats, privacy and state information.
- Purposeful short motion respects reduced-motion preferences.

## Preserved behavior

Camera presets, auto rotation, reset, fullscreen, image export, measurement, clipping, preset search/open/offline caching, private library save/reopen/remove, mesh inspection/visibility, sample designs, drag-and-drop and picker import, cancellation and validation feedback.

## Acceptance criteria

1. One stable H1; active model name visible after selection/import.
2. Panel navigation switches visible content and exposes selected state accessibly.
3. Viewport remains dominant on desktop and has no horizontal overflow on narrow screens.
4. Controls retain accessible names, focus states and touch-sized hit areas.
5. Personal imports remain local; no model payload reaches a server.
6. Existing import/offline/preset/viewer/accessibility E2E coverage passes.
7. Production build and GitHub Actions verification pass before merge.

## Verification boundary

Code and CI checks do not constitute visual approval. Compare deployed before/after at matching mobile (390px) and desktop widths; report unavailable physical-device or screen-reader checks.
