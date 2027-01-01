> **Historical verification record:** The following CI evidence predates the sample-only product-scope change on 1 January 2027. References to curated-catalog validation describe the old pipeline; the current Verify MeshSpace workflow focuses on importer fixtures, unit/type checks, production build and browser/accessibility tests. Import-format and Meshopt checks remain current.

# Phase 8 — Import safety verification

**Current status — 1 January 2027:** Automated importer safety and format acceptance are verified on main. The current CI suite passed 199 unit tests, 46 Playwright tests (2 skipped), production dependency audit (0 vulnerabilities), and production build. See main verification [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) and Pages deployment [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833). Svelte/type verification reported 0 errors and 14 warnings.


## Implemented protections

- Enforce an 80 MiB source-file limit and supported-format allow-list.
- Reject external GLTF buffers and image resources.
- Preflight GLB/GLTF geometry metadata, embedded buffer lengths and PNG/JPEG texture headers, with a combined 3,000,000 primitive-element ceiling across indexed and non-indexed draw modes.
- Check embedded GLTF data-URI buffer payload lengths against declared byte lengths; validate GLB BIN chunk presence, size and permitted padding before loader parsing.
- Validate every glTF bufferView against its declared embedded buffer, then check accessor byte alignment, element ranges, interleaved strides and sparse index/value payload ranges before loader parsing.
- Bound texture dimensions, per-image pixels, aggregate pixels, image count and estimated decoded texture memory.
- Inspect GLB image buffer views using bounded byte ranges.
- Parse OBJ and STL in a dedicated module worker when Worker is available; use an explicit synchronous fallback only when the API is unavailable.
- Transfer worker-owned typed geometry arrays without cloning the full parsed geometry again; create Three.js objects and mutate the scene on the main thread.
- Terminate OBJ/STL worker jobs immediately when cancelled.
- Use import sequence IDs to prevent stale results from replacing a newer import.
- Preserve the current model until the replacement is parsed and passes final checks.
- Display named import stages without inventing percentage progress.

## Format-specific behavior

| Format | Parsing location | Cancellation behavior |
|---|---|---|
| OBJ | Module worker; main-thread fallback if Worker is unavailable | Worker terminates immediately in worker mode; synchronous fallback cannot be interrupted |
| STL | Module worker; main-thread fallback if Worker is unavailable | Worker terminates immediately in worker mode; synchronous fallback cannot be interrupted |
| GLB | Main thread via GLTFLoader | Checked before and after parseAsync; cannot interrupt active parse |
| GLTF | Main thread via GLTFLoader | Checked before and after parseAsync; cannot interrupt active parse |

GLB/GLTF remain on the main thread because worker image-decoder compatibility and the GLTFLoader resource lifecycle have not yet been proven. Do not describe these formats as worker-isolated.

## Regression coverage

- Resource-budget unit tests for embedded PNG/JPEG and GLB buffer views.
- Importer regressions reject GLB BIN chunks shorter than declared buffers, excessive BIN padding and truncated GLTF data-URI buffers before loader parsing.
- Merged PR #39 adds importer regressions for bufferViews beyond the embedded buffer, accessor data beyond a bufferView and sparse values outside their bufferView, with focused unit coverage for alignment, matrix padding and interleaved/sparse ranges.
- Merged PR #40 adds sparse index-content checks for strictly increasing unsigned values within the accessor count, covering both GLB BIN chunks and self-contained GLTF data URIs.
- Merged PR #41 adds accessor min/max shape, finiteness, component-range and ordering checks, plus primitive metadata regressions.
- Merged PR #42 adds an IndexedDB cleanup-abort regression proving a secondary cleanup exception cannot mask the original save failure.
- Merged PR #43 validates actual embedded primitive index values against POSITION counts for GLB and self-contained GLTF, applying sparse accessor replacements before checking final values.
- Merged PR #41 validates accessor min/max shape, finiteness, component-range and component-wise ordering, with a GLB importer regression for inverted bounds.
- Primitive regressions cover normalized/signed/non-scalar index accessors, invalid primitive modes, incomplete triangle draw counts and mismatched vertex attribute counts.
- Primitive index payloads are scanned incrementally after geometry-budget enforcement; preflight does not expand a potentially large index accessor into a JavaScript number array.
- `KHR_meshopt_compression` and legacy `EXT_meshopt_compression` buffer-view metadata are validated separately against compressed source ranges, decoded view length/stride, mode, count and extension-specific filter constraints. Tagged KHR/EXT fallback buffers are restricted to parent bufferView references carrying the matching extension and cannot be used as compressed source buffers. CI loads a pinned Khronos Meshopt Cube Test model for KHR coverage and generates an original 24-vertex, 12-triangle cube glTF using version-0 `MeshoptEncoder.encodeGltfBuffer` for real legacy EXT decoding. The generated EXT fixture uses interleaved position/normal/UV attributes, compressed triangle indices and a tagged uncompressed fallback buffer; both fixtures keep binary data in data URIs and remain outside the public preset catalogue. Conflicting KHR/EXT declarations on a buffer or bufferView are rejected.
- Required Draco (`KHR_draco_mesh_compression`) and Basis Universal/KTX2 (`KHR_texture_basisu`) codecs are rejected before GLTFLoader with actionable export guidance; decoder/transcoder assets are not bundled.
- Meshopt fallback-buffer regressions accept correctly paired KHR and EXT references and reject uncompressed/other-extension views or compressed-source references to tagged fallback buffers.
- A browser regression imports the CI-generated version-0 `EXT_meshopt_compression` cube and asserts the decoded result has 24 vertices and 12 triangles. CI installs `meshoptimizer@1.3.0` only as a temporary test encoder (`--no-save`, `--package-lock=false`, scripts disabled); it is not a production/runtime dependency, and the generated fixture is not committed.
- Worker-core tests for OBJ and STL serialization, unique transfer buffers, stage ordering and invalid payload handling.
- Importer tests for pre-aborted requests, active worker termination, worker parser failure cleanup, finite-geometry validation in the main-thread fallback, and GLB/GLTF parse cancellation that stops awaiting immediately and disposes a late scene result. These controlled tests do not claim that the underlying `GLTFLoader.parseAsync` operation is interruptible.
- IndexedDB quota-failure test that verifies an actionable error and rollback of the failed save.
- IndexedDB save and delete transaction-abort tests that verify rollback and subsequent reads; cleanup-abort coverage confirms a secondary abort exception does not mask the original save failure.
- Merged PR #37 adds list/get read-transaction abort recovery tests, verifying failed reads reject and later reads still return persisted data.
- Browser test that verifies OBJ import creates a module worker.
- Browser test that verifies invalid import leaves the existing model visible.
- Browser test that injects a worker error event and verifies cleanup plus preservation of the active model.
- Browser race test that supersedes a pending worker import and verifies that the newer model wins.
- Unit test that verifies worker parser errors terminate and clean up the worker.
- Existing desktop/mobile/accessibility browser suite.

- Merged PR #58 adds GPU-resource cleanup for skinned GLTF models. `disposeModel()` collects unique `THREE.SkinnedMesh` skeletons and calls `Skeleton.dispose()` once per skeleton; Three.js releases both `boneTexture` and `previousBoneTexture`. The regression uses two skinned meshes sharing one skeleton and verifies both bone textures, both geometries and the shared material are disposed exactly once.

## Validation status

The merged worker-import implementation passed GitHub Actions run [#49066666589](https://github.com/leenusdarnal/MeshSpace/actions/runs/49066666589), including the unit/type verification, Chromium installation, production build and desktop/mobile/accessibility browser suite. This run includes the IndexedDB quota-handling follow-up in addition to worker parsing, error recovery and superseding-import race coverage.

The merged main commit then passed verification run [#49067834824](https://github.com/leenusdarnal/MeshSpace/actions/runs/49067834824), and GitHub Pages deployment run [#49067834850](https://github.com/leenusdarnal/MeshSpace/actions/runs/49067834850) completed successfully. These are hosted browser/build checks; physical Android low-memory testing has not been performed.

PR [#38](https://github.com/leenusdarnal/MeshSpace/pull/38) later passed full verification run [#49089183302](https://github.com/leenusdarnal/MeshSpace/actions/runs/49089183302). Its merge commit passed main verification run [#49089506654](https://github.com/leenusdarnal/MeshSpace/actions/runs/49089506654), and GitHub Pages deployment run [#49089506640](https://github.com/leenusdarnal/MeshSpace/actions/runs/49089506640) completed successfully. Merged PR [#39](https://github.com/leenusdarnal/MeshSpace/pull/39) completed full PR verification run [#49090707371](https://github.com/leenusdarnal/MeshSpace/actions/runs/49090707371), including catalog validation, unit/type checks, production build, Chromium desktop/mobile/accessibility tests and responsive screenshot upload. Merge commit `ecf8811` then passed main verification run [#49091047892](https://github.com/leenusdarnal/MeshSpace/actions/runs/49091047892), and the GitHub Pages deployment [#49091047885](https://github.com/leenusdarnal/MeshSpace/actions/runs/49091047885) completed successfully. Physical Android low-memory verification remains outstanding. PR #40's sparse-index checks completed the full verification workflow [#49091687327](https://github.com/leenusdarnal/MeshSpace/actions/runs/49091687327) on its current code head, including unit/type, production build, desktop/mobile/accessibility browser tests and screenshot artifact upload. PR #40 then merged as `da5c64b`; post-merge main verification run [#49092142963](https://github.com/leenusdarnal/MeshSpace/actions/runs/49092142963) and GitHub Pages deployment [#49092142927](https://github.com/leenusdarnal/MeshSpace/actions/runs/49092142927) both completed successfully. PR #43 then passed complete workflow [#49096641266](https://github.com/leenusdarnal/MeshSpace/actions/runs/49096641266) and merged as `b8caa57`; post-merge main verification [#49097063859](https://github.com/leenusdarnal/MeshSpace/actions/runs/49097063859) and GitHub Pages deployment [#49097063875](https://github.com/leenusdarnal/MeshSpace/actions/runs/49097063875) both succeeded. PR #45 added the pinned CC0 Khronos Meshopt compressed-model browser regression and passed [#49099222137](https://github.com/leenusdarnal/MeshSpace/actions/runs/49099222137), including 173 unit tests and 22 browser tests; merge commit `3ec6b25` passed main verification [#49099492124](https://github.com/leenusdarnal/MeshSpace/actions/runs/49099492124) and Pages deployment [#49099492128](https://github.com/leenusdarnal/MeshSpace/actions/runs/49099492128). PR #47 added legacy EXT validation and passed [#49100792626](https://github.com/leenusdarnal/MeshSpace/actions/runs/49100792626), including 177 unit tests and 22 browser tests. PR #48 cleared all Svelte warnings and passed [#49101210863](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101210863); its merge commit passed main verification [#49101478556](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101478556) and Pages deployment [#49101478525](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101478525). PR #49 added actionable preflight errors for required Draco/KTX2 codecs and passed [#49101614333](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101614333), including 179 unit tests, 22 browser tests and Svelte check with 0 warnings; merge commit `6a47aa8` passed post-merge main verification [#49101879788](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101879788) and GitHub Pages deployment [#49101879813](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101879813).

PR #58 verification [#49119383086](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119383086) passed formatting, production dependency audit, catalog validation, unit/type checks, production build and the full desktop/mobile/accessibility browser suite. It merged as `0c9f350922c2a81b7e7501656312916b75550062`; post-merge main verification [#49119715983](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119715983) and GitHub Pages deployment [#49119716004](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119716004) both completed successfully.

## Remaining Phase 8 / release acceptance work

- Complete the broader malformed, oversized and compressed-format fixture matrix. CI now exercises a real legacy EXT decoder path using a generated version-0 bitstream over original, deterministic 24-vertex, 12-triangle cube geometry with interleaved position/normal/UV attributes, plus the pinned KHR Meshopt cube asset. This verifies more than a single-triangle stream but is still a controlled test fixture; an independently sourced, legally redistributable EXT model would broaden real-world coverage further. Do not vendor the currently identified Khronos BrainStem sample without resolving its Poser EULA, or DragonAttenuation without resolving its Stanford Graphics Library terms; see their upstream [BrainStem licence](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea/Models/BrainStem/LICENSE.md) and [DragonAttenuation licence](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea/Models/DragonAttenuation/LICENSE.md). Draco/KTX2 remain unsupported and are rejected with explicit messages.
- GLB/GLTF parse cancellation now has deterministic importer-level unit coverage using a controlled pending `GLTFLoader.parseAsync` operation: the import rejects as soon as the signal aborts, and a later scene result is disposed instead of being committed. The loader operation itself remains noninterruptible and continues in the background until it settles; GLB/GLTF remain on the main thread. True parser interruption or worker isolation remains deferred until image-decoder compatibility, lifecycle cleanup, cancellation semantics and real-device memory/latency benefits are demonstrated.
- Benchmark representative GLB, GLTF, OBJ and STL assets on desktop and a mid-range Android device. Record fixture provenance/licence, byte size, geometry/texture counts, cold/warm load time, frame pacing and memory proxy. Do not substitute synthetic CI timings for device measurements.
- Basic physical Android PWA installation, standalone launch and offline app-shell reopening were user-verified on POCO X5 Pro / Android 14 / Brave for Android (latest Play Store version) on 13 December 2026; see [Phase 10C acceptance](PHASE-10C-ACCEPTANCE.md). Extended saved-model/preset offline behavior and low-memory import/recovery still require physical-device evidence.
- Keep the documented GLB/GLTF main-thread limitation unless a separate worker prototype demonstrates image-decoder compatibility, lifecycle cleanup, cancellation semantics and lower memory/latency on real devices.
