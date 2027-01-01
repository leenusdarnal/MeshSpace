# Phase 7 — GitHub Pages release and responsive acceptance

**Status:** Automated release and responsive acceptance verified on 1 January 2027. Manual physical-device acceptance remains in Phase 10C.

## Deployment boundary

- Production origin: https://leenusdarnal.github.io/MeshSpace/
- GitHub Pages base path: `/MeshSpace/`.
- Release verification run [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) passed on the current main commit after PR #111.
- GitHub Pages deployment run [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833) completed successfully.
- The service worker, manifest, startup model and application assets are expected under the same `/MeshSpace/` base path; browser/unit regressions cover manifest identity, scope and static asset behavior.

## Automated responsive evidence

The main verification workflow runs the production build in Chromium and exercises these viewport profiles:

| Profile              |              Viewport | Automated coverage                                                         |
| -------------------- | --------------------: | -------------------------------------------------------------------------- |
| Native mobile        |             390 × 844 | Canvas, workspace, Axe and no horizontal overflow                          |
| Tablet               |             768 × 900 | Main workspace regions and no horizontal overflow                          |
| Desktop              |           1440 × 1000 | Main workspace regions and no horizontal overflow                          |
| Wide desktop         |           1728 × 1100 | Main workspace regions and no horizontal overflow                          |
| Narrow mobile stress | 320 / 360 / 390 × 844 | Toolbar separation, orbit hint, action controls and no horizontal overflow |
| Short mobile         |             390 × 667 | Bottom-sheet bounds remain inside the viewer                               |

The responsive screenshot artifact [#18409684770](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770) was uploaded by the current main verification run. It contains Chromium software-rendered captures; it is not a physical-device screenshot or evidence of GPU-specific rendering.

## Current verification result

- 19 unit-test files / 199 unit tests passed.
- Playwright: 46 passed, 2 skipped.
- Production dependency audit: 0 vulnerabilities.
- Svelte/type verification: 0 errors, 14 warnings.
- Production build: passed.
- Desktop/mobile/Axe browser suite: passed.
- GitHub Pages deployment: passed.

## Remaining release acceptance

Physical Android visual/interaction review, installed PWA force-close and airplane-mode reopening with a saved personal model, real-device model import and low-memory recovery remain incomplete. Do not mark Phase 7 as fully device-verified based on hosted Chromium alone.
