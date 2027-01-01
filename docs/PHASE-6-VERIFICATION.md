# Phase 6 — Automated verification

## Scope

Phase 6 adds repeatable browser and accessibility regression checks to the existing Vitest, Svelte diagnostics and production build gates.

## Browser acceptance coverage

Desktop Chromium exercises the complete interaction suite:

- The production build generated with the GitHub Pages `/MeshSpace/` base path renders the workspace and WebGL model canvas.
- Camera presets and the CAD view expose their selected state.
- Measurement and clipping controls open; clipping can switch among X, Y and Z.
- Fullscreen can enter and exit, including the fixed-position fallback, without losing the viewer.
- The workspace remains usable at a 390px viewport.
- Axe scans WCAG 2.0/2.1/2.2 A/AA rules and blocks serious or critical violations.

Pixel 7 emulation runs one combined mobile acceptance test. It verifies the 390px layout, visible 3D canvas, no horizontal overflow, and a serious/critical axe scan in a single browser context. Desktop remains the full interaction test target; this avoids repeatedly creating mobile WebGL contexts on constrained hosted runners. The mobile context uses device scale factor 1 so software rendering does not allocate an unnecessarily large framebuffer.

## CI execution

The verification workflow installs pinned Playwright and axe-core browser-test tooling without modifying the application lockfile, installs Chromium, and builds with the GitHub Pages base path. The browser suite uses `e2e/serve-pages-preview.mjs` to serve the adapter-static output at `/MeshSpace/`, matching the deployment URL structure. This avoids relying on Vite preview's base handling, which SvelteKit overrides.

CI runs Playwright serially with retries disabled. A browser test must pass on its first attempt; recovered failures are not counted as clean results. Existing unit, Svelte/type and build checks remain required.

## Boundaries

- Browser automation runs Chromium desktop and Pixel 7 emulation. It does not prove behavior on every physical browser or device.
- WebGL is enabled using Chromium's software renderer. GPU-specific rendering differences still require device testing.
- Axe is an automated audit, not a complete WCAG conformance certification. Manual keyboard, screen-reader, contrast and physical-device checks remain part of release QA.
- The file picker, actual imported-file formats, browser install prompt and Android standalone launch require separate manual/device acceptance.

## Latest hosted evidence — 1 January 2027

The current main verification [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) completed successfully after PR #111. It passed 19 unit-test files / 199 tests, 46 Playwright tests (2 skipped), formatting, production dependency audit (0 vulnerabilities), production build, and desktop/mobile/Axe browser tests. Svelte/type verification reported 0 errors and 14 warnings. The responsive screenshot artifact is [#18409684770](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770).

**Status:** Automated Phase 6 gates are verified. Axe and Playwright evidence does not certify full WCAG conformance. Manual screen-reader, full keyboard-only, contrast and physical-browser reviews remain open under Phase 10C.
