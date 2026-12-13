# Threat model

## Assets and trust boundaries

- User-selected GLB, GLTF, OBJ and STL files.
- Metadata, textures and linked resources inside or referenced by a model.
- Browser memory, WebGL resources and IndexedDB records containing source model files.
- Static application assets delivered from GitHub Pages.

All imported files are untrusted. MeshSpace does not need server access to parse a local model.

## Principal risks

- Malformed model data causing parser exceptions or browser crashes.
- Large or highly complex geometry exhausting memory or GPU resources.
- Malformed GLTF files attempting to resolve external buffer or texture URLs.
- Embedded metadata containing misleading names or unsafe text.
- Long-running parse operations making the interface unresponsive.

## Mitigations in scope

- Enforce a file extension allow-list, non-empty input and an 80 MB source-file limit before parsing.
- Validate the GLB 2.0 header and JSON chunk, then reject external buffer and image URIs in both GLB and standalone GLTF before invoking Three.js loaders.
- Preflight geometry complexity before invoking Three.js loaders: glTF accessor/primitive metadata, OBJ face triangulation and binary/ASCII STL triangle records are checked against limits of 1,000,000 vertices, 1,000,000 triangles, 5,000 glTF primitives and a 128 MiB estimated decoded geometry footprint. Embedded PNG/JPEG image headers are checked before loader parsing, with an 8,192 px maximum dimension, 16,777,216 pixels per image, 24,000,000 aggregate pixels, 128 MiB estimated decoded texture memory and a 128-image ceiling. GLB buffer-view image ranges and data-URI payloads are bounds-checked. Merged PR #39 adds bufferView and accessor payload bounds, including interleaved and sparse byte ranges, before invoking the loader. PR #40 additionally reads only the bounded embedded sparse-index bytes and checks that unsigned index values are strictly increasing and less than the accessor count; the PR passed full verification workflow [#49091687327](https://github.com/leenusdarnal/MeshSpace/actions/runs/49091687327), then merged as `da5c64b`; post-merge verification [#49092142963](https://github.com/leenusdarnal/MeshSpace/actions/runs/49092142963) and Pages deployment [#49092142927](https://github.com/leenusdarnal/MeshSpace/actions/runs/49092142927) both succeeded.
- Treat the geometry footprint as a conservative estimate, not exact browser/GPU accounting; reject invalid or non-finite geometry metadata.
- Validate glTF accessor min/max component shape, finite values, integer representation bounds and component-wise ordering (merged PR #41); validate primitive index metadata and preflight actual embedded index values against POSITION vertex counts, including sparse replacements (current implementation group).
- Keep model files local and do not upload them.
- Enforce the same extension and 80 MB size checks before saving in IndexedDB.
- Treat IndexedDB as device-local convenience storage, not backup; browser quota and eviction can remove stored models.
- Render imported metadata as text, never as HTML.
- Run OBJ/STL parsing and geometry serialization in a dedicated module worker; transfer only typed geometry arrays back to the main thread, where Three.js scene objects are created.
- Terminate active OBJ/STL workers on cancellation and reject stale import results. GLB/GLTF parsing remains on the main thread; cancellation stops awaiting `parseAsync` and disposes any late scene result, but cannot stop the underlying parser operation. Importer-level unit tests use a controlled pending parse for both formats to verify immediate abort rejection and late-result cleanup; they do not prove interruption or reclaim parser memory before the operation settles.
- Keep the previous active scene until the replacement has parsed and passed final geometry checks. Dispose staged geometry on failure/cancellation.
- Catch loader errors and preserve the last valid model where possible.
- Revoke temporary object URLs after parsing.
- Add format-specific and size-boundary tests as import handling evolves.

## PWA cache boundary

- The service worker handles same-origin GET requests only; it does not intercept cross-origin requests or non-GET operations.
- It precaches the generated application build, static app assets and prerendered pages. Runtime caching is limited to same-origin scripts, styles, images, fonts and the web manifest.
- Imported model files are selected as local File objects and stored in IndexedDB. They are not added to Cache Storage, uploaded, or fetched from remote model URLs.
- Cache names are versioned and scoped to the MeshSpace prefix; activation removes only older MeshSpace caches.
- Cache Storage is browser-managed convenience storage and may be cleared or evicted. It is not a backup or a guarantee of permanent offline availability.

## Residual risks

The source-size and preflight budgets reduce resource-exhaustion risk but do not make parsing a sandbox. Texture checks inspect image headers before decoding; they do not prove that every compressed image payload is valid. GLB/GLTF parsing and the no-Worker fallback still run on the main thread, and resource estimates are not exact browser/GPU accounting. Worker isolation is limited to OBJ/STL when the Worker API is available; if it is unavailable, the importer explicitly falls back to synchronous main-thread parsing. GLB/GLTF parsing also remains on the main thread. Worker jobs support cancellation, and the UI reports named stages rather than estimated percentages. IndexedDB quota failures are converted into actionable local-storage guidance, and the failed write is aborted so a partial model record is not retained. GLB/GLTF cannot be interrupted while GLTFLoader.parseAsync is running. Browser tests now cover a synthetic worker error event with active-model recovery and a superseding-import race; they do not simulate every browser process crash or cancellation during a genuinely long-running parse. Representative-model performance measurements and physical low-memory mobile testing remain outstanding. Merged PR #41 adds accessor min/max shape, finite-value, component-range and ordering checks, and merged PR #42 adds IndexedDB cleanup-abort failure coverage. The current implementation group adds actual primitive index-value checks, including sparse overrides. Broader decoder-backed compressed fixtures, representative-model benchmarks and physical Android low-memory/offline testing remain release acceptance work. A malicious but syntactically valid model may still trigger expensive parser work. Do not use MeshSpace as a trusted CAD conversion service.

## Review

Revisit this model before introducing persistence, remote model URLs, sharing, plugins or server-side processing. Apply ForgeKit's [Threat Modeling skill](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/threat-modeling).
