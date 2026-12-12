# Roadmap

Status is based on committed code and verified checks, not on planned work.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Project brief, repository inspection and architecture decisions | Initial brief, architecture, decisions and contributor instructions completed; revisit when scope changes |
| 1 | SvelteKit shell and responsive 3D viewport | Implemented; type-check, tests and production build pass in CI; deployed to GitHub Pages |
| 2 | Reliable import validation and format-specific error handling | GLB, self-contained GLTF, OBJ and STL are supported; GLB/GLTF reject external buffer and image URIs before loader parsing. GLB/GLTF use the Meshopt decoder for `EXT_meshopt_compression`. STEP/STP remain explicitly unsupported pending a separately reviewed CAD-kernel integration |
| 3 | Persistent IndexedDB model library | Implemented and verified: save, list, reopen and delete with unit tests |
| 4 | Viewer controls, model information and inspection tools | Orthographic isometric/top/front/right views, bounded zoom, model inspector, mesh visibility browser, two-point surface distance and three-point angle measurement, X/Y/Z clipping inspection, bangle-specific CAD guides, reduced-motion-aware rotation and PNG viewport export implemented |
| 5 | PWA installability and offline behavior | Implemented and verified: manifest, mobile install metadata, 192px/512px raster and scalable SVG icons, versioned service-worker precache, offline navigation fallback and install/connectivity UI; desktop offline model round-trip and Android install/standalone launch verified |
| 6 | Automated unit, browser and accessibility tests | 39 unit tests across 8 files expected after GLB resource regression tests; Svelte/type checks and production build run in CI. Mobile browser QA verified view presets, CAD toggle, two-point distance and unit conversion, clipping on X/Y/Z, valid non-empty PNG export and Model Browser |
| 7 | GitHub Pages release verification and mobile QA | GitHub Pages deployment verified; 390 × 844 mobile viewport smoke test and Android PWA install verified |
| 8 | Maintenance, security review and release handover | In progress: GLB/GLTF external-resource validation hardened in this change. Remaining: decompressed geometry/texture memory limits, parser responsiveness/recovery, bundle-size review and native CAD parser licensing review before any STEP/IGES integration |

Phase 5 verification is recorded in [PWA-OFFLINE.md](PWA-OFFLINE.md).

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
