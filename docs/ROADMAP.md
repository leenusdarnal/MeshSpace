# Roadmap

Status is based on merged code and verified checks, not on planned work. MeshSpace is now scoped to built-in sample designs and user-owned local imports. The public preset catalogue, bundled public models, third-party model-source directory and preset-specific offline cache have been retired.

## Phase 3 — Private local model library acceptance

**Status:** Automated acceptance is covered by the regression suites. User models remain in IndexedDB for the current browser origin/profile; model bytes are not uploaded or copied into app-shell Cache Storage.

Verified paths include:

- Save, list, reopen and two-step delete of supported private models.
- Offline app-shell reload after service-worker control, with the bundled wristwatch startup scene and a saved personal GLB both available.
- No outbound POST, PUT or PATCH and no fixture-payload request during the personal import/save flow.
- Graceful session-only import when IndexedDB is blocked by browser policy.
- Recovery from a stale saved entry removed by another tab without replacing the currently loaded model.
- Storage quota and aborted IndexedDB transaction handling, plus database reconnection after another context deletes the database connection.

Automated browser coverage does not prove backup, cross-device sync, first-visit offline launch, physical Android force-close/airplane-mode relaunch, or low-memory device behavior. Browser storage can be cleared or evicted; users must keep original model files as backups. These physical-device checks remain tracked in Phase 10C.

## Phase 6–10 acceptance status — 1 January 2027

Hosted acceptance for Phases 6–8 is verified on the current main commit after PR #111. Run [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) passed 19 unit-test files / 199 tests, 46 Playwright tests (2 skipped), production dependency audit (0 vulnerabilities), formatting, Svelte/type verification (0 errors, 14 warnings), production build, and desktop/mobile/Axe browser checks. GitHub Pages deployment [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833) succeeded. Responsive evidence is artifact [#18409684770](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770).

- **Phase 6:** automated unit, browser, keyboard-interaction and Axe gates are verified. Manual screen-reader, full keyboard-only and physical assistive-technology review remain in Phase 10C.
- **Phase 7:** automated responsive viewport and GitHub Pages release gates are verified. Physical Android visual and interaction review remains partial.
- **Phase 8:** automated importer safety and Meshopt decoder regression coverage is verified. Real-device performance, low-memory recovery and independently sourced complex decoder fixtures remain open.
- **Phase 9:** sample-only product implementation is complete. A new browser regression captures both bangle designs in dark and light themes for rendered visual review.
- **Phase 10:** implementation and hosted acceptance are substantially complete; release sign-off remains blocked on the manual/device/performance items recorded in Phase 10C. Do not mark UI-7 Verified without rendered review evidence.

## Current phase status

| Phase | Scope                                                           | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Project brief, repository inspection and architecture decisions | Completed: brief, architecture, decisions and contributor instructions are committed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 1     | SvelteKit shell and responsive 3D viewport                      | Implemented and deployed to GitHub Pages.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2     | Supported-format import and validation                          | **Automated acceptance verified** on 1 January 2027: GLB, self-contained GLTF, OBJ and STL paths are covered by importer, resource-budget, buffer-validation, worker and browser regressions. GLB/GLTF reject external buffer/image URIs before loader parsing; Meshopt decoding is enabled. STEP/STP remain explicitly unsupported. Physical-device import/performance acceptance remains in Phase 10C.                                                                                                                                             |
| 3     | Private local model library                                     | **Automated acceptance complete:** IndexedDB save/list/reopen/delete, same-origin browser-profile storage, no-upload network regression, offline app-shell reload with both startup model and saved personal model, session-only import when IndexedDB is blocked, stale-entry recovery, quota/transaction rollback and cross-tab database reconnection are covered. Physical-device force-close/offline relaunch and low-memory checks remain separate acceptance work.                                                                             |
| 4     | Viewer controls and inspection                                  | **Automated acceptance complete:** camera presets, model/mesh visibility, distance/angle math, X/Y/Z clipping controls, clipping close/reset, PNG export signature, responsive tool controls and inspector draw-range/material-group counts are covered. Surface picking and sectioning remain visual mesh operations, not tolerance-certified CAD/B-rep operations.                                                                                                                                                                                 |
| 5     | PWA shell and offline app delivery                              | **Automated acceptance complete in PR #109:** manifest/base paths/icons, same-origin GET interception, mutation and cross-origin bypass, successful-response caching, versioned cache cleanup, install-prompt success/failure, offline status transitions, first-use wristwatch caching and private-model exclusion from Cache Storage are covered. CI: 198 unit tests and 46 browser tests passed (2 skipped); production audit/build and Pages deployment passed. Physical Android force-close/offline relaunch and low-memory checks remain open. |
| 6     | Automated unit, browser and accessibility checks                | **Automated acceptance verified:** 19 test files / 199 unit tests, 46 Playwright tests passed (2 skipped), production dependency audit found 0 vulnerabilities, and Axe blocking-violation gates passed in run [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784). Manual screen-reader, full keyboard-only, contrast and physical-device checks remain in Phase 10C.                                                                                                                                                |
| 7     | GitHub Pages release and responsive smoke QA                    | **Automated release acceptance verified:** main verification [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784), deployment [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833), and responsive screenshot artifact [#18409684770](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770) passed. Physical Android visual and interaction acceptance remains partial.                                                                              |
| 8     | Import safety, resilience and release hardening                 | **Automated importer acceptance verified:** format validation, GLB/GLTF buffer/accessor/sparse/primitive checks, 80 MiB source limit, geometry/texture budgets, KHR/EXT Meshopt fixtures, OBJ/STL workers, cancellation and GPU-resource disposal pass the current CI suite. Independently sourced complex decoder fixtures, real-device import benchmarks and low-memory Android checks remain open.                                                                                                                                                |
| 9     | Built-in sample designs and private-model workflow              | **Core implementation complete:** local CC0 Gold Wristwatch startup showcase, Plain Gold Bangle and Wrapped Gold Bangle as the only selectable samples, demand-loaded bangle geometry, separate private IndexedDB models, and no public catalogue. Shared studio lighting was strengthened in PR #111; dark/light rendered acceptance captures for both bangle samples are being added.                                                                                                                                                              |
| 10    | Workspace UX, component architecture and release acceptance     | Core 10A/10B implementation and automated 10C responsive/PWA gates are in place. **Release acceptance remains partial:** manual bangle lighting review, screen-reader/contrast review, physical Android saved-model/offline/touch checks, representative-device import/frame-pacing benchmarks and low-memory recovery evidence remain outstanding.                                                                                                                                                                                                  |

## Delivery priorities

### 1. Keep the built-in sample experience focused

- Keep the procedural neutral sample as the first-run model.
- Retain the optional built-in sample designs already included in application code.
- Load optional geometry only after a user selects the design.
- Do not reintroduce public preset assets, a public catalogue manifest, third-party model discovery or preview thumbnails unless product scope is explicitly changed.

**Exit gate:** first load requests no public model binaries or catalogue data; sample selection works; personal imports and saved models remain separate.

### 2. Preserve the local-first import and library boundary

- Continue supporting GLB, self-contained GLTF, OBJ and STL within the documented file-size/resource limits.
- Validate untrusted files before scene commit and preserve the current model on cancellation or failure.
- Keep user files in the browser-local IndexedDB library; never send model bytes to a server.
- Keep imported personal model data outside the app-shell cache.
- Retain offline app-shell and IndexedDB reopen regressions.

**Exit gate:** unit tests, importer fixtures, browser tests, type checks, production build and local-first/offline regressions pass.

### 3. Finalize the workspace and device acceptance

- Review the sample-design panel, My models, Inspect, Measure and Clip in both themes.
- Review responsive captures at 320, 360, 390, 420, 640, 768, 1024, 1280, 1440 and 1728 CSS-pixel widths.
- Profile representative small/medium/large GLB, GLTF, OBJ and STL imports on a mid-range phone.
- Verify physical Android personal-model import, saved-model reopen, offline shell reload, touch interaction and low-memory recovery.
- Perform manual keyboard, screen-reader, focus, contrast, zoom and reduced-motion review.
- Verify GitHub Pages deployment and all URLs under `/MeshSpace`.

**Exit gate:** all critical/high issues resolved or explicitly accepted; automated and manual evidence is recorded separately; no claim of full accessibility or physical-device acceptance is inferred from hosted CI.

## Deferred work

- STEP/STP/IGES import: deferred pending explicit licensing review, package-size and WASM assessment, and low-memory mobile performance evidence.
- Draco and KTX2/Basis support: deferred until decoder/transcoder assets, real fixtures and browser coverage are available.
- Public model catalogue, contribution workflow, third-party model-source directory, catalogue thumbnails and per-preset offline caching: removed from current product scope by ADR 0005.

## Viewer accuracy boundaries

- Surface measurement is a straight-line distance between two ray-picked triangle-mesh surface points. It is a visual mesh measurement, not a native B-rep edge/face query or tolerance-certified CAD measurement.
- The clipping tool hides geometry on one side of a world-space plane. It does not generate a closed or watertight section cap.
- Built-in bangle dimensions and section illustrations describe those sample reconstructions only. They do not apply to arbitrary imported models.
- OBJ/STL have no standardized linear units in these files; MeshSpace reports distances as source units rather than assuming millimetres.

## Delivery rule

Each phase must have observable acceptance criteria, focused tests and a reviewed diff. Follow ForgeKit's [Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md), [Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md) and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md). Do not mark a phase complete solely because files have been generated.

## Personal-model local-first and offline reload evidence

- PR #64 adds a Playwright check that saves a private GLB, waits until the service worker controls the page, disables network access, reloads the app shell and reopens the model from IndexedDB. PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058), post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670) passed.
- PR #65 adds a browser regression asserting that private-model import/save emits no outbound POST, PUT or PATCH request. PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395), post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791) passed.

**Evidence boundary:** the offline reload test begins after service-worker control has been established; it does not prove first-ever offline launch or physical Android force-close/relaunch. The no-upload regression checks mutation-method requests during the exercised import flow; it is targeted regression coverage, not a formal proof against every possible network data-exfiltration path. Extended physical Android saved-model checks, low-memory recovery, touch behavior, performance and manual accessibility acceptance remain open.


## Mobile sample selection and framing acceptance — 1 January 2027

- PR [#114](https://github.com/leenusdarnal/MeshSpace/pull/114) is merged as `df85614495eca269501ee71fda2f661333883964`; issue [#113](https://github.com/leenusdarnal/MeshSpace/issues/113) is closed.
- The Wrapped Gold Bangle keeps its sample-specific camera framing through both selection and Reset view. On narrow screens, selecting a sample returns the viewer card to the visible area below the sticky header, accounting for the header's actual height when its controls wrap.
- The updated Playwright regression captures 320, 360, 390 and 420 CSS-pixel widths and asserts that the viewer remains below the sticky header. PR verification [#503](https://github.com/leenusdarnal/MeshSpace/actions/runs/53176872832) passed; the four screenshots in [artifact #18417015777](https://github.com/leenusdarnal/MeshSpace/actions/runs/53176872832/artifacts/18417015777) were visually reviewed.
- Post-merge main verification [#504](https://github.com/leenusdarnal/MeshSpace/actions/runs/53177462586) and GitHub Pages deployment [#192](https://github.com/leenusdarnal/MeshSpace/actions/runs/53177462643) both passed on the merge commit.

**Acceptance boundary:** this closes the automated narrow-mobile sample-viewer regression. It does not close physical Android touch/GPU/low-memory testing, manual keyboard/screen-reader/contrast review or representative-device import/frame-pacing benchmarks. Those remain Phase 10C release-acceptance tasks.
