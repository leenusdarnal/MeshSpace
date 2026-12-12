# Model format support

| Format | Current handling | Important limits |
| --- | --- | --- |
| GLB | Supported through Three.js GLTFLoader | glTF 2.0 binary; the file header and declared length are validated before parsing. Linear dimensions are converted from metres to millimetres in the viewer. |
| GLTF | Supported only when all buffers and URI-based images are embedded as data URIs | External .bin, image and remote URLs are rejected. Linear dimensions are converted from metres to millimetres in the viewer. Export as GLB to package resources into one file. |
| OBJ | Geometry parsed through OBJLoader, including polygon faces such as quads | OBJ material libraries (.mtl) and external texture files are not loaded. Units are not standardized; values remain in source units. |
| STL | ASCII and binary triangle meshes parsed through STLLoader | File units are not standardized; values remain in source units and embedded per-face colours are not preserved. |
| STEP / STP | Not supported | CAD B-rep solid format; requires a dedicated CAD import/triangulation engine. Export as GLB, STL or OBJ for viewing. |
| FBX | Not supported | No FBX loader is configured. |


## First bundled model: Plain Gold Bangle

The initial scene uses a deterministic, generated reconstruction of the supplied bangle rather than embedding the uploaded GLB binary. It matches the source's nominal torus dimensions (65 mm outer diameter, 58 mm inner diameter, 3.5 mm section) and mesh density (24,576 vertices and 49,152 triangles). Its material uses the source GLB's inspected PBR base colour, metallic factor and roughness. This is a faithful preview reconstruction, not a byte-for-byte import of the supplied file; the original GLB remains available as a separate test fixture.

## Import safeguards

- The source file must be non-empty and no larger than 80 MB.
- The extension is checked before any file contents are parsed.
- GLB files must have a valid glTF 2.0 binary header and matching declared byte length.
- Standalone GLTF files may only use embedded data URIs or buffer-view resources. This avoids unexpected network requests for missing sidecars.
- A model must contain renderable mesh geometry. A successful parser response without a mesh is not treated as a successful import.
- Loader failures do not replace the model already in the viewport.
- STEP and STP are recognized explicitly and receive an actionable conversion message rather than a generic unsupported-file error.

The size limit is a guardrail, not a guarantee that every browser or device can parse a file of that size. Available memory and GPU limits vary. Treat imported model files as untrusted.

## Recommended interchange

Use self-contained GLB when possible. It packages scene resources into a single file, preserves PBR material data and avoids separate .bin, .mtl or texture sidecars.

## Loader references

- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
- [Three.js OBJLoader](https://threejs.org/docs/pages/OBJLoader.html)
- [Three.js STLLoader](https://threejs.org/docs/pages/STLLoader.html)
- [ForgeKit Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md)
