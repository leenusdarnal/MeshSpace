# Roadmap

Status is based on merged code and verified checks, not on planned work. Implementation order is dependency-driven: protect the import/runtime boundary first, establish the curated catalog contract second, then build the UI and offline behavior on top of those stable contracts.

## Current phase status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Project brief, repository inspection and architecture decisions | Completed: brief, architecture, accepted decisions and contributor instructions are committed. |
| 1 | SvelteKit shell and responsive 3D viewport | Implemented and deployed to GitHub Pages. |
| 2 | Supported-format import and validation | GLB, self-contained GLTF, OBJ and STL import paths exist; GLB/GLTF reject external buffer/image URIs before loader parsing. Meshopt decoding is enabled. STEP/STP remain unsupported. |
| 3 | Private local model library | Implemented: IndexedDB save, list, reopen and delete. User model bytes stay in the current browser origin/profile. PR #62 proves an already-saved personal GLB can be reopened while network access is disabled without reloading. PR #64 adds a controlled offline app-shell reload regression: it waits for service-worker control, disables network access, reloads the shell and reopens the IndexedDB model. PR #65 adds a browser guard that observes no outbound POST, PUT or PATCH request during private-model import/save. |
| 4 | Viewer controls and inspection | Implemented: camera presets, model/mesh inspector, distance and angle tools, X/Y/Z clipping, PNG viewport export and optional bangle-specific guide content. The general-purpose sample is the default; bangle reconstructions and guides are optional examples. |
| 5 | PWA shell and offline app delivery | Implemented: manifest, install metadata, service-worker app-shell cache and offline navigation fallback. Desktop offline shell + IndexedDB model round-trip are documented as verified. Physical Android PWA install, standalone launch and offline app-shell reopening were user-verified on a POCO X5 Pro (Android 14, Brave for Android, latest Play Store version) on 13 December 2026; the remaining device-specific model-library, preset-cache, touch-interaction and performance checks remain open. PR #62's offline personal-model reopen regression passed full PR verification [#49126379132](https://github.com/leenusdarnal/MeshSpace/actions/runs/49126379132). PR #64 adds controlled offline app-shell reload + IndexedDB reopen coverage; its PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058), post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670) passed. PR #65 adds a no-outbound-mutation-request regression for private-model import; its PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395), post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791) passed. See [PHASE-10C-ACCEPTANCE.md](PHASE-10C-ACCEPTANCE.md). |
| 6 | Automated unit, browser and accessibility checks | Implementation PR #12 is merged. The merged main commit has a successful verification run (#49020008313); the separate failing run (#49020007921) should be investigated only if it is reproducible or required by branch protection. Manual keyboard/screen-reader and real-device checks remain separate acceptance work. See [PHASE-6-VERIFICATION.md](PHASE-6-VERIFICATION.md). |
| 7 | GitHub Pages release and responsive smoke QA | Deployment and 390 × 844 responsive browser smoke coverage are recorded. Physical Android install, standalone launch and offline app-shell reopening are verified on POCO X5 Pro / Android 14 / Brave for Android (latest Play Store version); extended device acceptance remains open. |
| 8 | Import safety, resilience and release hardening | Importer protections are implemented through merged PRs #38–#52 and #58: embedded buffer and bufferView bounds, accessor alignment/stride and sparse ranges, sparse index content, accessor min/max metadata, IndexedDB cleanup-abort handling, primitive index-value validation, bounded preflight memory, aggregate draw-element limits, Meshopt fallback-buffer ownership, a generated version-0 legacy EXT decoder fixture and explicit disposal of shared Three.js skeleton resources. PR #58 releases both active and previous bone textures when skinned models are disposed, with a regression proving shared skeleton cleanup happens once. OBJ/STL use a cancellable module worker. GLB/GLTF remain on the main thread; importer-level tests prove cancellation stops awaiting and disposes a late scene result, but `GLTFLoader.parseAsync` itself remains noninterruptible. CI loads a pinned CC0 Khronos `KHR_meshopt_compression` asset and a generated version-0 legacy EXT decoder fixture based on original 24-vertex, 12-triangle cube geometry with interleaved attributes; both KHR and legacy EXT metadata are validated, including tagged fallback-buffer ownership. Required Draco/KTX2 codecs are rejected with actionable messages but their decoders are not bundled. Remaining release acceptance includes independently sourced complex-model decoder fixtures, representative-model/device benchmarks and extended physical Android saved-model/preset offline and low-memory checks. Basic installation, standalone launch and offline app-shell reopening are user-verified; hosted CI is not a substitute for device measurements. See [PHASE-8-VERIFICATION.md](PHASE-8-VERIFICATION.md). |
| 9 | Curated preset catalog and GitHub contribution workflow | Completed in merged PRs #18–#20, #56–#57 and #68. The public catalog now contains 32 self-contained GLB 2.0 models from Kenney CC0 packs, spanning nature, space, furniture, animals, food, vehicles, props, architecture and accessibility. Every entry records its exact byte size, official source-pack URL, creator, CC0-1.0 licence and attribution. Twelve source GLBs had their relative PNG textures embedded to satisfy the no-external-resource contract. PR #68 adds desktop and mobile browser coverage that opens all 32 presets. See [MODEL-CATALOG-SOURCES.md](MODEL-CATALOG-SOURCES.md). |
| 10 | Workspace UX, component architecture and final quality pass | Phase 10A workspace UX and 10B component extraction are complete in merged PRs #22–#30. Phase 10C automated Chromium responsive checks at 390/768/1440/1728, mobile measure/clip coverage, Axe serious/critical checks and screenshot artifacts pass in post-merge main verification run [#49119715983](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119715983). The matching GitHub Pages deployment [#49119716004](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119716004) succeeded. PR #48 removed the non-reactive viewport and unused CSS warnings; Svelte check reports 0 errors and 0 warnings. Basic physical Android PWA installation, standalone launch and offline app-shell reopening are user-verified on POCO X5 Pro / Android 14 / Brave for Android (latest Play Store version). PR #62 checks offline reopen while the app remains loaded. PR #64 additionally checks offline shell reload and IndexedDB model reopen after service-worker control. PR #65 verifies that private-model import/save sends no outbound POST, PUT or PATCH request. Extended physical-device saved-model/preset offline and low-memory checks, representative-device performance measurements and manual screen-reader/keyboard/contrast/reduced-motion review remain pending. See [PHASE-10C-ACCEPTANCE.md](PHASE-10C-ACCEPTANCE.md). |

## Implementation execution order

The phase numbers describe deliverable groups; execute the work in the following order to avoid building UI against unstable file, catalog or cache contracts.

### Step 1 — Phase 8A: Import resource safety (first)

**Goal:** A malformed or deceptively small compressed file cannot exhaust browser memory/GPU resources or destroy the currently loaded model.

Tasks:
1. Define explicit configurable limits for source bytes, decoded vertex/triangle counts, mesh primitive count, texture dimensions/texel budget and total estimated decoded memory. Existing geometry and texture budgets cover glTF, OBJ and STL; merged PR #38 adds embedded buffer-length checks, merged PR #39 adds bufferView/accessor byte-range validation, merged PR #40 adds sparse index-content validation, and merged PRs #41–#43 add accessor min/max semantic validation and primitive index-value verification. Document that estimates are conservative browser-side guards, not exact GPU accounting.
2. Move OBJ/STL parsing and geometry serialization into a module worker; keep Three.js scene construction and mutation on the main thread. GLB/GLTF remain on the main thread until worker image-decoder compatibility is proven.
3. Add cancellable import jobs with visible named stages. OBJ/STL worker jobs terminate immediately on cancellation; GLB/GLTF parsing now races the abort signal so the import UI stops waiting immediately; the underlying GLTFLoader parseAsync operation itself cannot be interrupted, and any late scene result is disposed. This prevents stale scene commits and late resource leaks, but memory used by the ongoing parse is not reclaimed until parsing completes. Do not invent percentage progress.
4. Validate resource budgets before committing a parsed model to the active scene. Preserve the previous scene on failure/cancel.
5. Add malicious/oversized, malformed, valid compressed and recovery fixtures; test cancellation, resource-limit errors and IndexedDB quota failure.
6. Review dependency/licence and static asset implications for worker/decoder bundles.

**Exit gate:** unit tests, Svelte/type checks, production build, Playwright import regressions and manual low-memory mobile smoke all pass. Threat-model and import docs updated. No preset catalog implementation begins before the shared importer contract and resource limits are settled.

### Step 2 — Phase 9A: Preset catalog schema and repository assets

**Goal:** Establish a deterministic, reviewable public catalog before building its UI.

Tasks:
1. Add `static/models/catalog.json` with a versioned schema and stable unique slugs.
2. Add `static/models/` and a small, diverse starter set of redistributable, self-contained GLB examples. Avoid making jewellery the default or dominant category.
3. Store each asset and optional preview in a slug-named subfolder. Include title, description, category/tags, format, relative asset path, byte size, source URL, creator, licence identifier and attribution text.
4. Add schema validation and CI checks for duplicate IDs, path traversal, missing files, file-size ceilings, supported self-contained formats and required licence/attribution fields.
5. Add a contribution guide/template explaining how to prepare a model PR, prove redistribution rights, create previews and test the model locally.
6. Verify catalog and asset URLs under both local development and GitHub Pages `/MeshSpace` base path.

**Exit gate:** catalog validator passes; every starter asset imports through the hardened production importer; attribution/licence review is complete; static build serves catalog/assets at the correct base path.

### Step 3 — Phase 9B: Preset and personal library UI

**Goal:** Make the two model sources clear and independent.

Tasks:
1. Completed in this slice: replace the forced bangle first-run state with a neutral general-purpose sample; retain bangle designs as optional examples.
2. Add separate **Preset models** and **My models** views/sections.
3. Preset selection loads the catalog asset into the viewer without copying it into the user's private library unless they explicitly save it.
4. Personal file picker/drop flow continues to save only to IndexedDB; never send file bytes to GitHub or a server.
5. Show format, size, attribution/licence and model source clearly; keep domain-specific guides visible only for the relevant sample/model.
6. Add a **Contribute a model** link to the repository contribution guide and pull-request workflow. Explain that personal uploads are not public contributions.

**Exit gate:** browser tests prove preset selection, personal import, library separation, no network upload of personal file bytes, attribution visibility and correct empty/error/loading states.

### Step 4 — Phase 9C: Explicit offline preset storage

**Goal:** Let users selectively keep public presets available offline without making the initial app download large.

Tasks:
1. Add a dedicated versioned Cache Storage namespace for selected preset assets; do not mix it with the service-worker app-shell cache.
2. Add explicit **Save offline / Remove offline** actions and truthful states: online-only, downloading, saved offline, failed/unavailable.
3. Cache only the selected asset (and preview only if required); never precache every catalog model.
4. Preserve the preset cache across app-shell version updates. Add safe cleanup for removed/obsolete catalog entries without deleting user data unexpectedly.
5. Handle quota failures, interrupted downloads, integrity/size checks and offline reopen.
6. Keep personal uploads in IndexedDB; do not duplicate them into the preset cache.

**Exit gate:** offline Playwright/browser tests prove a selected preset reopens after network loss and after an app-shell update; quota/interrupted-download tests pass; cache ownership and removal behavior are documented.

### Step 5 — Phase 10A: Workspace UX and responsive layout

**Goal:** Make the viewer generic, calm and usable on phones.

Tasks:
1. Keep the canvas dominant and use stable app identity; show the selected model name as model metadata, not the page title.
2. Group camera controls and primary actions into a compact toolbar; avoid overlapping measurement/clipping panels.
3. Use a mobile bottom tool sheet/collapsible inspector rather than several viewport overlays. The active measurement and clipping panels now share one collapsible sheet on narrow screens; desktop panel placement remains unchanged. Regression coverage checks keyboard-accessible collapse/expand, panel availability, viewport bounds, horizontal overflow and serious/critical axe violations.
4. Increase common touch targets to at least 44 CSS px on touch layouts; preserve compact desktop density.
5. Replace text-glyph icons with one consistent SVG icon family and remove duplicated instructional copy.
6. Keep jewellery/bangle-specific dimensions, CAD guides and section illustrations conditional on the relevant sample only.

**Exit gate:** reviewed screenshots at 390, 768, 1440 and 1728 widths for default, preset, personal upload, measure and clip states; keyboard and axe checks pass; no overflow/overlay collisions.

### Step 6 — Phase 10B: Component extraction and maintainability

**Goal:** Reduce route-level coupling without changing behavior.

Extract in small PRs:
- `ViewerCanvas` — the viewport host, drop target, fullscreen surface and canvas styling are extracted into `src/lib/components/ViewerCanvas.svelte` in merged PR #24. Three.js initialization, rendering, resize observation and disposal intentionally remain route-owned for this first boundary slice.
- `ViewerToolbar` — extracted into `src/lib/components/ViewerToolbar.svelte` in merged PR #23; the route retains ownership of viewer state and callbacks.
- `MeasurementPanel` — presentational controls and responsive panel layout extracted in merged PR #25; point picking, geometry, formatting and measurement state remain route-owned.
- `ClippingPanel` — axis, offset, reset and close controls extracted in merged PR #26; clipping-plane creation, scene updates and clipping state remain route-owned.
- `PresetModelBrowser` — public catalogue search, presentation, attribution and offline-state rendering extracted in merged PR #27; catalog loading, import and Cache Storage operations remain route-owned.
- `PersonalModelLibrary` — browser-facing file picker and presentation extracted in merged PR #28; IndexedDB operations, import state and saved-model actions remain route-owned.
- `ModelInspector` — geometry summaries and mesh visibility/search controls extracted in merged PR #29; Three.js objects, mesh visibility mutations and inspector state remain route-owned.
- `ImportFeedback` — extracted in merged PR #30; import progress, cancellation affordance, error/notice announcements and local-storage warning presentation are reusable, while import lifecycle, cancellation controllers and error state remain route-owned.

Keep domain logic in `src/lib/models/` and test it independently. Do not combine a large component rewrite with import-security or cache behavior changes.

**Exit gate:** completed in merged PRs #23–#30; behavior-preserving extractions passed unit, browser, accessibility and build checks.

### Step 7 — Phase 10C: Device, performance and release acceptance

**Goal:** Confirm the finished experience on actual target devices and browsers.

Tasks:
1. Capture and review screenshots for key states at 390/768/1440/1728 widths.
2. Run physical Android PWA install/standalone/offline checks and record device/browser/version evidence.
3. Profile representative small/medium/large GLB, GLTF, OBJ and STL models on a mid-range phone; record load time, memory proxy, frame pacing and recovery.
4. Test app-shell offline, saved personal model offline, saved preset offline, cache eviction/quota failure and upgrade behavior.
5. Perform manual keyboard, screen-reader, focus, contrast and reduced-motion review.
6. Verify GitHub Pages deployment and all URLs with `/MeshSpace` base path.

**Exit gate:** all critical/high issues resolved or explicitly accepted; release checklist and verification docs updated with real evidence.

## Deferred work — STEP/IGES and additional compression

STEP/STP/IGES integration remains outside the critical path. A candidate importer has LGPL-2.1 licensing implications and substantial WASM, latency and memory costs. Do not add it until there is an explicit licensing decision and mobile performance proof. Draco and KTX2/Basis support are also deferred until there are real fixtures, decoder/transcoder assets and CI/browser coverage.

## Research decisions

### STEP / STP support

A promising browser-side candidate is [@sunbox/occt-import-js](https://www.npmjs.com/package/@sunbox/occt-import-js) 0.0.29. Its upstream README documents an ESM factory, a reusable module worker, a WASM asset, STEP/IGES/BREP readers, explicit output linear-unit selection and mesh triangulation parameters. The worker transfers the input buffer and returns a hierarchy plus Three.js-compatible mesh arrays.

The package metadata declares **LGPL-2.1**. MeshSpace's MIT project license does not remove the obligations associated with redistributing or linking a third-party LGPL component. Before integration, review the applicable LGPL terms, preserve notices and source/relocation requirements, and obtain an explicit licensing decision. Also measure the compressed and uncompressed WASM payload, first-use latency, parse-time memory and behavior on low-memory mobile devices. Keep the runtime and worker as separate, versioned static assets and run parsing off the main thread. Do not silently add the dependency until these conditions are addressed.

References:
- [Upstream importer README and worker contract](https://github.com/SunboX/occt-import-js)
- [npm package metadata and license](https://www.npmjs.com/package/@sunbox/occt-import-js)
- [OpenCascade.js bundler and WASM guidance](https://ocjs.org/docs/getting-started/configure-bundler)

### glTF compression

Three.js documents `GLTFLoader.setMeshoptDecoder()` for `EXT_meshopt_compression`. MeshSpace now loads the decoder lazily for GLB/GLTF imports. Draco geometry and KTX2/Basis textures are not yet enabled; they require separately configured decoders/transcoders and deployable static assets. Add them only with compressed test fixtures and CI/browser verification.

Reference: [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html).

## Viewer accuracy boundaries

- Surface measurement is a straight-line distance between two ray-picked triangle-mesh surface points. It is a visual mesh measurement, not a native B-rep edge/face query or tolerance-certified CAD measurement.
- The clipping tool hides geometry on one side of a world-space plane. It does not generate a closed or watertight section cap.
- The initial bangle dimension labels and section inset describe the supplied bangle reconstruction only. They do not apply to arbitrary imported models.
- OBJ/STL have no standardized linear units in these files; MeshSpace reports distances as source units rather than assuming millimetres.

## Delivery rule

Each phase must have observable acceptance criteria, focused tests and a reviewed diff. Follow ForgeKit's [Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md) stages 7–10 and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md). Do not mark a phase complete solely because files have been generated.


## Personal-model local-first and offline reload regressions — 13 December 2026

- PR #64 (`bf46a7d8175afa67fd77fedb4f423433196d622d`) adds a Playwright check that saves a private GLB, waits until the service worker controls the page, disables network access, reloads the app shell and reopens the model from IndexedDB. PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058), post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and GitHub Pages deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670) passed.
- PR #65 (`66056e4a565d5d630e1c6850e1ec0aaa2371b3f0`) adds a browser regression asserting that private-model import/save emits no outbound POST, PUT or PATCH request. PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395), post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and GitHub Pages deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791) passed.

**Evidence boundary:** the offline reload test begins from a page already controlled by the service worker; it does not prove first-ever offline launch or physical Android force-close/relaunch. The no-upload regression checks for mutation-method requests during this import flow; it is targeted regression coverage, not a formal proof against every possible network data-exfiltration path. Extended physical Android saved-model/preset checks, low-memory recovery, touch behavior, performance and manual accessibility acceptance remain open.


## Phase 10C — extended UI refinement scope

The initial Phase 10A workspace redesign and 10B component extraction remain complete. The following work is tracked as an additional Phase 10C quality pass; it is not considered complete merely because it is documented.

1. **Appearance:** finish Light / Dark / System theme behavior, local persistence, system preference handling and contrast/state verification. PR #72 currently introduces the first light/dark toggle slice; confirm its CI and merge status before treating it as delivered.
2. **Preset catalogue:** compact thumbnail-led cards, category filters, sorting and grid/list presentation. Preserve existing catalogue metadata, search, attribution, licensing and offline-save behavior.
3. **Viewer controls:** refine camera/tool/export grouping and ensure mobile measurement/clipping controls use one predictable collapsible tray without obstructing the model.
4. **My Models:** improve local-library visual hierarchy, file metadata and open/remove actions while preserving IndexedDB-only personal storage.
5. **Navigation and motion:** refine mobile panel transitions and purposeful micro-interactions; honor reduced-motion preferences.
6. **Visual QA:** capture and review native responsive layouts at 390/768/1440/1728px, including catalogue, library, inspector, both themes and active tool states. Desktop-site mode on a phone is a separate compatibility case.
7. **Accessibility and device acceptance:** verify keyboard/focus, screen-reader labels, contrast, 44px touch targets, reduced motion, POCO X5 Pro/Android 14/Brave behavior, offline model/preset workflows and representative model performance.

**Exit gate:** all implemented UI states pass production build, type/unit/browser and accessibility checks; screenshots are visually reviewed; unresolved physical-device/manual checks are explicitly recorded rather than marked complete. No change may weaken local-first privacy, model import safety, catalogue attribution or offline-cache boundaries.

### UI redesign follow-up scope

The detailed UI design and acceptance plan is maintained in:
- [UI-REDESIGN.md](UI-REDESIGN.md) — approved visual direction, theme, catalogue, viewer, library and responsive behaviour.
- [UI-IMPLEMENTATION-ROADMAP.md](UI-IMPLEMENTATION-ROADMAP.md) — staged implementation work packages and exit criteria.
- [UI-QUALITY-AUDIT.md](UI-QUALITY-AUDIT.md) — screenshot-derived findings, evidence classes and verification log.

The current follow-up scope includes the Light/Dark/System appearance system, compact preset catalogue with filters/sorting, lightweight model thumbnails, viewer toolbar/mobile tool tray refinement, My Models visual refinement, reduced-motion-aware interactions and evidence-based visual/device acceptance. These are planned follow-up tasks; they are not marked complete by this documentation update. PR #72 is merged and its light/dark implementation is now on main; Light/Dark/System remains the documented target.
