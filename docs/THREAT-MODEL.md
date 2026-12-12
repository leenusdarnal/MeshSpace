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
- Preflight geometry complexity before invoking Three.js loaders: glTF accessor/primitive metadata, OBJ face triangulation and binary/ASCII STL triangle records are checked against limits of 1,000,000 vertices, 1,000,000 triangles, 5,000 glTF primitives and a 128 MiB estimated decoded geometry footprint.
- Treat the geometry footprint as a conservative estimate, not exact browser/GPU accounting; reject invalid or non-finite geometry metadata.
- Keep model files local and do not upload them.
- Enforce the same extension and 80 MB size checks before saving in IndexedDB.
- Treat IndexedDB as device-local convenience storage, not backup; browser quota and eviction can remove stored models.
- Render imported metadata as text, never as HTML.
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

The source-size limit alone does not bound decoded resources. Pre-parse geometry budgets now reduce the risk from excessive vertex/triangle counts, but decoded image dimensions/texture memory are not yet budgeted, parsing still runs on the main thread, and estimated memory is not exact GPU accounting. A malicious but syntactically valid model may still consume excessive resources or trigger expensive parser work. The current application is not a sandbox against malicious parser inputs. Do not use it as a trusted CAD conversion service.

## Review

Revisit this model before introducing persistence, remote model URLs, sharing, plugins or server-side processing. Apply ForgeKit's [Threat Modeling skill](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/threat-modeling).
