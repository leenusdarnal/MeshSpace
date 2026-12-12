# Phase 6 — Automated verification

## Scope

Phase 6 adds repeatable browser and accessibility regression checks to the existing Vitest, Svelte diagnostics and production build gates.

## Browser acceptance coverage

The Playwright suite checks:

- The production build generated with the GitHub Pages `/MeshSpace/` base path renders the workspace and WebGL model canvas.
- Camera presets and the CAD view expose their selected state.
- Measurement and clipping controls open; clipping can switch among X, Y and Z.
- Fullscreen can enter and exit, including the fixed-position fallback, without losing the viewer.
- The 390px mobile layout does not introduce horizontal page overflow.
- Axe scans WCAG 2.0/2.1/2.2 A/AA rules and blocks serious or critical violations.

## CI execution

The verification workflow installs pinned Playwright and axe-core browser-test tooling without modifying the application lockfile, installs Chromium, and builds with the GitHub Pages base path. The browser suite uses `e2e/serve-pages-preview.mjs` to serve the adapter-static output at `/MeshSpace/`, matching the deployment URL structure. This avoids relying on Vite preview's base handling, which SvelteKit overrides. Existing unit, Svelte/type and build checks remain required.

## Boundaries

- Browser automation runs Chromium desktop and Pixel 7 emulation. It does not prove behavior on every physical browser or device.
- WebGL is enabled using Chromium's software renderer only if supported by the runner; GPU-specific rendering differences still require device testing.
- Axe is an automated audit, not a complete WCAG conformance certification. Manual keyboard, screen-reader, contrast and physical-device checks remain part of release QA.
- The file picker, actual imported-file formats, browser install prompt and Android standalone launch require separate manual/device acceptance.

## Evidence

The Phase 6 pull request and its CI checks are the authoritative implementation and verification record. Phase 6 remains in progress until all required checks pass and the remaining manual acceptance items are explicitly recorded.
