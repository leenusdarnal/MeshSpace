# Detailed Local Startup Model — Design

## Intent

Replace the neutral faceted startup sphere with the original Grab3D Gold Wristwatch model. The default view should show a visibly detailed, different object that communicates MeshSpace's 3D viewer purpose, while keeping the app lightweight and fully self-contained at runtime.

## Goals

- Bundle the original CC0 Gold Wristwatch GLB locally at `static/models/wristwatch.glb`.
- Load it as the default sample through the existing validated importer and scale it to millimetres.
- Present its dial toward the default camera, center it, and frame it in the existing viewer.
- Keep all PBR textures embedded; do not make third-party requests at runtime.
- Preserve Plain Gold Bangle and Wrapped Gold Bangle unchanged as the only selectable built-in designs.
- Record the model source and CC0 notice in the repository.

## Non-goals

- Do not add a public catalogue, search, model filters, download link, or third-party model discovery.
- Do not add the wristwatch to the sample selector or private My Models.
- Do not modify the existing bangle model files.
- Do not add animation, physics or new dependencies.
- Do not claim the illustrative wristwatch is manufacturing-accurate CAD.

## Approaches considered

1. Increase the polygon count of the neutral sphere. Rejected because it remains an unrelated placeholder object and has no visible product detail.
2. Reuse one of the two existing bangle models. Rejected because the requested default must be a different model and the selectable examples should retain their current purpose.
3. Bundle a third-party CC0 model as one local startup showcase. **Chosen:** Grab3D's Gold Wristwatch is about 1.2 MB, 14,822 triangles, has five named mesh parts, three embedded 2K PBR texture images, and three separate hands. Local bundling avoids runtime network dependency. The Explore selector still lists only the two existing bangles.

## Design

The exact source GLB is bundled at `static/models/wristwatch.glb`. It is loaded from `import.meta.env.BASE_URL` through `loadModelFile` in `src/lib/models/import.ts`; this reuses the app's GLB container, external-resource, geometry and texture-budget validation and its metres-to-millimetres conversion. The model is rotated from its source front axis so the dial faces the viewer, centered before camera framing, and identified as **Gold Wristwatch**. The dimensions are shown in millimetres as illustrative display dimensions.

The source's CC0 notice and provenance are included alongside the asset. No runtime request to Grab3D is permitted. Startup loading is cancellable on page teardown or when a user starts importing a different model.

## Constraints

- Keep the static asset under the repository's `/MeshSpace` base path.
- Do not modify `src/lib/models/bangle.ts` or `src/lib/models/twin-gold-hoops.ts`.
- Do not add the startup showcase to the sample selector or IndexedDB.
- Keep offline delivery local and same-origin.
