# Phase 8 — Import safety verification

## Implemented protections

- Enforce an 80 MiB source-file limit and supported-format allow-list.
- Reject external GLTF buffers and image resources.
- Preflight GLB/GLTF geometry metadata and embedded PNG/JPEG texture headers.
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
- Worker-core tests for OBJ and STL serialization, unique transfer buffers, stage ordering and invalid payload handling.
- Importer tests for pre-aborted requests, active worker termination, worker parser failure cleanup and finite-geometry validation in the main-thread fallback.
- IndexedDB quota-failure test that verifies an actionable error and rollback of the failed save.
- Browser test that verifies OBJ import creates a module worker.
- Browser test that verifies invalid import leaves the existing model visible.
- Browser test that injects a worker error event and verifies cleanup plus preservation of the active model.
- Browser race test that supersedes a pending worker import and verifies that the newer model wins.
- Unit test that verifies worker parser errors terminate and clean up the worker.
- Existing desktop/mobile/accessibility browser suite.

## Validation status

The worker-import head `78cc443` passed GitHub Actions run [#49066303984](https://github.com/leenusdarnal/MeshSpace/actions/runs/49066303984): 11 unit-test files / 73 tests passed; `svelte-check` reported 0 errors and 0 warnings; Chromium installation and the production build passed; the desktop/mobile/accessibility browser suite reported 11 passed and 1 skipped. Browser coverage now includes actual OBJ worker creation, synthetic worker-error recovery with preservation of the active model, and a superseding-import race where the newer import wins and the pending worker is terminated. The worker is emitted as a separate 172.03 kB uncompressed asset, loaded only when OBJ/STL import creates the worker. This is a bundle-size observation, not a representative-model performance benchmark. Physical Android low-memory testing has not been performed.

## Remaining Phase 8 work

- Prove GLB/GLTF worker compatibility or retain the documented main-thread limitation with performance evidence.
- Add deterministic cancellation-during-a-real-long-running-parse coverage; current tests verify immediate termination of a pending worker and a superseding-import race.
- Add broader malformed/oversized/compressed fixtures and recovery tests.
- Benchmark representative OBJ/STL models on desktop and mobile; current 172.03 kB figure is the uncompressed worker asset size only.
- Run physical Android low-memory smoke tests and record device/browser/version evidence.
- Expand IndexedDB transaction-failure and cleanup coverage beyond quota rollback.
