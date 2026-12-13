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
- Browser test that verifies OBJ import creates a module worker.
- Browser test that verifies invalid import leaves the existing model visible.
- Existing desktop/mobile/accessibility browser suite.

## Validation status

The worker-import head `94e32f7` passed unit tests, Svelte/TypeScript checks, production build and the full desktop/mobile/accessibility suite. Additional fallback-parser validation, worker-error cleanup and transfer-buffer memory changes are newer than that successful run and require a fresh GitHub Actions run before acceptance. Physical Android low-memory testing has not been performed.

## Remaining Phase 8 work

- Prove GLB/GLTF worker compatibility or retain the documented main-thread limitation with performance evidence.
- Add deterministic worker crash, cancellation-during-parse and stale-result browser tests.
- Add broader malformed/oversized/compressed fixtures and recovery tests.
- Review worker/decoder bundle sizes and representative model load performance.
- Run physical Android low-memory smoke tests and record device/browser/version evidence.
- Review IndexedDB quota and cleanup behavior during failed/cancelled imports.
