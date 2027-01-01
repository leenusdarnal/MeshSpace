# Phase 2 — Supported-format import and validation

**Status:** Automated implementation and regression acceptance verified on 1 January 2027.

## Supported input boundary

| Format | Supported behavior | Explicit limitation |
| --- | --- | --- |
| GLB | glTF 2.0 binary, embedded buffer and images; Meshopt decoding | External resources rejected; Draco and KTX2/Basis-required files rejected with actionable guidance |
| GLTF | Self-contained glTF 2.0 JSON with embedded data-URI buffers and images | External buffers, images and sidecars rejected |
| OBJ | Geometry and polygon faces parsed in a background worker | MTL and texture sidecars are not loaded |
| STL | ASCII and binary triangle geometry parsed in a background worker | STL does not carry a standardized unit declaration |
| STEP/STP | Recognized and rejected with a supported-format explanation | Not supported; no CAD kernel is bundled |

The importer enforces the documented 80 MB source-file limit, rejects empty or malformed files, validates GLB headers/chunks and glTF embedded buffer/accessor/index ranges, and applies geometry and texture resource budgets before parsing. Model data is treated as untrusted input.

## Safety and recovery behavior

- Reject external glTF resources before loader parsing; no external sidecar fetch is permitted.
- Validate required glTF extensions and reject unsupported required Draco or KTX2/Basis dependencies before parsing.
- Validate embedded buffer lengths, buffer-view ranges, accessor bounds, sparse indices and primitive indices.
- Apply format-specific geometry and texture budgets before allocating/rendering untrusted model data.
- Parse OBJ and STL in a worker and transfer geometry buffers back to the main thread.
- Support cancellation and stale-import suppression. A failed or cancelled import must not replace the currently active model.
- Dispose of geometry/material/texture resources when replacing or abandoning a successfully parsed model.
- Keep personal model data in the browser-local workflow; import does not upload model bytes.

## Automated acceptance evidence

The post-Phase-1 main verification run [#53140516706](https://github.com/leenusdarnal/MeshSpace/actions/runs/53140516706) completed successfully on 1 January 2027:

- Production dependency audit: **0 vulnerabilities**.
- Unit tests: **18 files, 187 tests passed**.
- Svelte/TypeScript check: **0 errors, 14 existing warnings**.
- Production build: passed.
- Playwright desktop/mobile/accessibility suite: **40 passed, 2 skipped**.
- Responsive acceptance screenshots: uploaded successfully.
- GitHub Pages deployment run [#53140516687](https://github.com/leenusdarnal/MeshSpace/actions/runs/53140516687): passed.

The importer-related test modules include `import.test.ts`, `gltf-buffer-validation.test.ts`, `model-import-worker-core.test.ts`, `resource-budget.test.ts`, and the relevant workspace browser regressions. Coverage includes malformed GLB/GLTF metadata, external resource rejection, unsupported required extensions, out-of-range primitive/sparse indices, geometry limits, worker parsing, cancellation/failure recovery, and preserving the active model after invalid imports.

## Remaining boundaries

Automated acceptance does not establish representative-device import time, frame pacing, peak memory, low-memory recovery or physical-device behavior. Those measurements are retained in Phase 10C and must not be inferred from desktop CI. STEP/STP, Draco and KTX2/Basis remain intentionally unsupported until their runtime, licensing, fixture and mobile-memory implications are reviewed.

**Phase 2 exit decision:** The supported-format import and validation implementation is complete and its automated acceptance gates pass. Physical-device profiling and manual Android import acceptance remain separate release-quality tasks; they do not block the Phase 2 code scope and are tracked in Phase 10C.
