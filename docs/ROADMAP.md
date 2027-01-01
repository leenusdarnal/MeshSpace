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

## Phase 5 — PWA shell and offline delivery acceptance

Automated acceptance covers the installable manifest and icons, GitHub Pages-relative start/scope paths, service-worker GET/same-origin request boundaries, mutation and third-party bypass, successful-response cache rules, versioned shell-cache cleanup, install-prompt acceptance/failure, connectivity-state feedback, first-use startup wristwatch caching, and exclusion of private imported model bytes from Cache Storage.

End-to-end offline acceptance also reloads the app shell without network access, checks the startup wristwatch, reopens a saved IndexedDB model, and restores the online/offline-ready indicator.

The existing user-verified physical Android record covers installation, standalone launch and basic offline app-shell use on POCO X5 Pro / Android 14 / Brave for Android. Force-close plus airplane-mode restart with a saved personal model, low-memory recovery and device-specific cache eviction remain outside hosted CI and tracked in Phase 10C.

## Current phase status

| Phase | Scope                                                           | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Project brief, repository inspection and architecture decisions | Completed: brief, architecture, decisions and contributor instructions are committed.                                                                                                                                                                                                                                                                                                                                                                                    |
| 1     | SvelteKit shell and responsive 3D viewport                      | Implemented and deployed to GitHub Pages.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2     | Supported-format import and validation                          | **Automated acceptance verified** on 1 January 2027: GLB, self-contained GLTF, OBJ and STL paths are covered by importer, resource-budget, buffer-validation, worker and browser regressions. GLB/GLTF reject external buffer/image URIs before loader parsing; Meshopt decoding is enabled. STEP/STP remain explicitly unsupported. Physical-device import/performance acceptance remains in Phase 10C.                                                                 |
| 3     | Private local model library                                     | **Automated acceptance complete:** IndexedDB save/list/reopen/delete, same-origin browser-profile storage, no-upload network regression, offline app-shell reload with both startup model and saved personal model, session-only import when IndexedDB is blocked, stale-entry recovery, quota/transaction rollback and cross-tab database reconnection are covered. Physical-device force-close/offline relaunch and low-memory checks remain separate acceptance work. |
| 4     | Viewer controls and inspection                                  | **Automated acceptance complete:** camera presets, model/mesh visibility, distance/angle math, X/Y/Z clipping controls, clipping close/reset, PNG export signature, responsive tool controls and inspector draw-range/material-group counts are covered. Surface picking and sectioning remain visual mesh operations, not tolerance-certified CAD/B-rep operations.                                                                                                     |
| 5     | PWA shell and offline app delivery                              | **Automated acceptance expanded:** manifest identity/icons/base path, same-origin GET interception, mutation/cross-origin bypass, successful-response cache rules, versioned-cache cleanup, accepted/failed install prompts, offline connectivity status, first-use wristwatch caching and private-model exclusion from Cache Storage are covered. Physical Android force-close/offline relaunch and low-memory checks remain open.                                      |
| 6     | Automated unit, browser and accessibility checks                | Implemented: unit, Svelte/TypeScript, Playwright, responsive and Axe checks run in Verify MeshSpace. Manual keyboard and screen-reader checks remain separate acceptance work.                                                                                                                                                                                                                                                                                           |
| 7     | GitHub Pages release and responsive smoke QA                    | Deployment is automated and the latest main deployment was verified. Physical-device visual and interaction acceptance remains partial.                                                                                                                                                                                                                                                                                                                                  |
| 8     | Import safety, resilience and release hardening                 | Implemented through importer validation, resource budgets, cancellation, worker parsing for OBJ/STL, Meshopt fixture coverage and Three.js resource disposal. Remaining acceptance includes independently sourced complex decoder fixtures, representative device benchmarks and low-memory mobile checks.                                                                                                                                                               |
| 9     | Built-in sample designs and private-model workflow              | Implemented: neutral procedural model at first run; optional bangle geometry is loaded on demand; user-imported models stay separate in IndexedDB. Public preset catalogue and third-party model-source directory are removed by the product-scope decision recorded in ADR 0005.                                                                                                                                                                                        |
| 10    | Workspace UX, component architecture and release acceptance     | Core 10A/10B UX and component extraction are implemented. Recent work added system-aware appearance, lighter startup, demand-driven rendering and mobile control spacing. Remaining work is visual/device acceptance, manual accessibility review and model-performance evidence.                                                                                                                                                                                        |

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
