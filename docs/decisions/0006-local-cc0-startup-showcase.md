# 0006 — Local CC0 first-run showcase model

- **Status:** Accepted
- **Date:** 1 January 2027
- **Amends:** [ADR 0005 — Built-in sample designs only](0005-built-in-samples-only.md)

## Context

The neutral low-poly sphere was technically lightweight but did not communicate MeshSpace's intended use as a detailed 3D model viewer. The product owner requested a more detailed first-run model sourced from the web, distinct from the two existing bangle designs, while retaining a lightweight application and local/offline operation.

## Decision

- Replace the neutral sphere with the **Gold Wristwatch** GLB from Grab3D as the default, non-selectable first-run showcase.
- Bundle the original 1,205,756-byte GLB at `static/models/wristwatch.glb`; never fetch the asset from Grab3D at runtime.
- Preserve the original CC0 1.0 notice and source provenance in `static/models/LICENSE-wristwatch.txt` and `static/models/README.md`.
- Load it using the existing validated model-import path, which rejects external GLTF resources and enforces the same geometry/texture budgets as user imports.
- Keep the existing **Plain Gold Bangle** and **Wrapped Gold Bangle** as the only selectable built-in sample designs. The wristwatch remains the startup showcase and does not appear as another option or get written to My Models.
- Do not restore the public preset catalogue, third-party source directory, model discovery, filters, contributions or a public model cache.

## Source and asset facts

- Source page: https://grab3d.com/models/props/wristwatch/
- GLB: https://grab3d.com/dl/wristwatch/wristwatch.glb
- License: CC0 1.0 Universal; the original publisher states that attribution is not required.
- Source dimensions: approximately 80 × 62 × 47 mm after the importer's metres-to-millimetres conversion.
- Geometry: 14,822 triangles; five named renderable parts (watch body, crystal and three hands).
- Textures: three embedded PBR texture images, 2K.
- The asset is illustrative, not a manufacturing-accurate CAD reference.

## Consequences

- The first frame is a detailed watch display instead of a neutral sphere.
- The application adds a roughly 1.2 MB local binary, but avoids a runtime third-party request and can include the asset in same-origin static/offline delivery.
- The GLB is parsed through the existing importer, not an unbounded standalone loader path.
- Explore remains simple: only the two existing bangle designs are selectable.

## Acceptance

1. A first-run session loads the bundled wristwatch from the MeshSpace origin under the configured base path.
2. No request is made to Grab3D or another third-party host at runtime.
3. The startup GLB has 14,822 triangles, five renderable meshes, three embedded images/textures and a valid glTF 2.0 container.
4. The default model is centered, correctly oriented, visible at desktop and mobile viewports, and uses millimetres for the displayed dimensions.
5. Plain Gold Bangle and Wrapped Gold Bangle still load unchanged from their existing local modules.
6. The wristwatch is not added to My Models and is not exposed as a third sample selector option.
7. CI verifies the bundle, startup geometry, responsive viewer and offline/static build behavior.
