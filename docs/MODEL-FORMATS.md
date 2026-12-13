# Model format support

| Format | Current handling | Important limits |
| --- | --- | --- |
| GLB | Supported through Three.js GLTFLoader with Meshopt decoder | glTF 2.0 binary; the file header and declared length are validated before parsing. `EXT_meshopt_compression` geometry is supported. Linear dimensions are converted from metres to millimetres in the viewer. |
| GLTF | Supported through Three.js GLTFLoader with Meshopt decoder when all buffers and URI-based images are embedded as data URIs | External .bin, image and remote URLs are rejected. `EXT_meshopt_compression` geometry is supported. Linear dimensions are converted from metres to millimetres in the viewer. Export as GLB to package resources into one file. |
| OBJ | Geometry parsed through OBJLoader, including polygon faces such as quads | OBJ material libraries (.mtl) and external texture files are not loaded. Units are not standardized; values remain in source units. |
| STL | ASCII and binary triangle meshes parsed through STLLoader | File units are not standardized; values remain in source units and embedded per-face colours are not preserved. |
| STEP / STP | Not supported | CAD B-rep solid format; requires a dedicated CAD import/triangulation engine. Export as GLB, STL or OBJ for viewing. |
| FBX | Not supported | No FBX loader is configured. |


## First bundled model: Plain Gold Bangle

The initial scene uses a deterministic, generated reconstruction of the supplied bangle rather than embedding the uploaded GLB binary. It matches the source's nominal torus dimensions (65 mm outer diameter, 58 mm inner diameter, 3.5 mm section) and mesh density (24,576 vertices and 49,152 triangles). Its material uses the source GLB's inspected PBR base colour, metallic factor and roughness. This is a faithful preview reconstruction, not a byte-for-byte import of the supplied file; the original GLB remains available as a separate test fixture.

## Built-in starter designs

- **Wrapped Gold Bangle**: the default visual reconstruction from the supplied jewelry photograph. It shows one rounded circular hoop with four groups of three fine raised wrap wires, positioned at the top, right, bottom and left sides of the bangle. The body and twelve wrap wires are separate named meshes and can be controlled through the Model Browser.
- **Plain Gold Bangle**: the original supplied-design reconstruction with nominal dimensions documented above.
- The wrapped-bangle photograph does not provide a scale or physical dimensions. Its model size is illustrative only and is labelled as model/source units. Do not treat it as a manufacturing drawing or dimensionally faithful CAD source.
- Both starter designs are procedural Three.js geometry and can be switched in the Starter Designs panel. They are not imported source GLB/STEP files.
- The wrapped bangle uses metallic physical materials with clearcoat and a multi-directional studio-light setup plus the generated room environment to produce warm key highlights, soft fill and edge reflections.

## Viewer inspection tools

- The camera uses orthographic projection for consistent CAD-style proportions, with isometric, top, front and right presets. Zoom is bounded to avoid losing the model.
- Measurement tools use mesh ray-picking for straight-line distance between two selected surface points or the smaller angle A–B–C using three picked points, with B as the vertex. GLB/GLTF linear dimensions are displayed in millimetres and can be converted for display to centimetres or inches. OBJ/STL have no standardized unit declaration, so measurements are labelled in source units rather than assuming millimetres.
- The Model Browser lists mesh objects and lets users show or hide individual meshes or restore all mesh visibility. It is a mesh-level visibility list, not a full CAD assembly hierarchy.
- The clipping tool applies a movable world-space plane on X, Y or Z. Geometry on the negative side is hidden. It is a visual inspection aid only: it does not create a capped, watertight section solid and should not be used as a manufacturing drawing.
- PNG export captures the rendered 3D viewport, not the surrounding application interface.
- The bangle-specific CAD detail overlay is a static dimension-guide aid for the initial reconstructed bangle. Those nominal values do not automatically apply to imported models.
- The viewer honours the operating system's reduced-motion preference by disabling automatic rotation at startup.

## Import safeguards

- The source file must be non-empty and no larger than 80 MB.
- The extension is checked before any file contents are parsed.
- GLB files must have a valid glTF 2.0 binary header and matching declared byte length.
- Standalone GLTF files may only use embedded data URIs or buffer-view resources. This avoids unexpected network requests for missing sidecars.
- A model must contain renderable mesh geometry. A successful parser response without a mesh is not treated as a successful import.
- Loader failures do not replace the model already in the viewport.
- STEP and STP are recognized explicitly and receive an actionable conversion message rather than a generic unsupported-file error.

The size limit is a guardrail, not a guarantee that every browser or device can parse a file of that size. Available memory and GPU limits vary. Treat imported model files as untrusted.

## Embedded texture handling\n\nFor GLB and self-contained GLTF imports, embedded PNG and JPEG image headers are inspected before invoking Three.js. MeshSpace checks image dimensions, per-image pixel counts, aggregate pixel count, image count and estimated RGBA texture memory including approximate mipmap overhead. GLB images stored in buffer views are checked against the referenced binary buffer bounds. External image URLs remain rejected. These are conservative preflight limits, not exact GPU memory accounting; the browser decoder and renderer may use additional memory.\n\nCurrent preflight ceilings: 8,192 pixels per dimension; 16,777,216 pixels per image; 24,000,000 pixels total; 128 MiB estimated decoded texture memory; 128 embedded images. Embedded formats other than PNG and JPEG are rejected by this preflight and should be converted to a supported format.\n\n## Recommended interchange

Use self-contained GLB when possible. It packages scene resources into a single file, preserves PBR material data and avoids separate .bin, .mtl or texture sidecars.

## Loader references

- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
- [Three.js OBJLoader](https://threejs.org/docs/pages/OBJLoader.html)
- [Three.js STLLoader](https://threejs.org/docs/pages/STLLoader.html)
- [ForgeKit Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md)
