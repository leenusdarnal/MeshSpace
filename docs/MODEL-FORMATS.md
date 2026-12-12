# Model format support

| Format | Initial handling | Known limitation |
| --- | --- | --- |
| GLB | Supported through Three.js GLTFLoader | Compressed assets may require optional decoders/plugins not configured in the first slice |
| GLTF | Supported when referenced resources are embedded or resolvable | A single-file picker does not package external .bin buffers or textures |
| OBJ | Geometry parsed through OBJLoader | MTL and texture sidecars are not imported |
| STL | Geometry parsed through STLLoader | Neutral material; embedded colours are not preserved |
| FBX | Not supported | No FBX loader in the initial build |
| STEP | Not supported | Requires a CAD parser/conversion pipeline, not a mesh loader |

## Import limits

The initial client-side file limit is 80 MB. This is a guardrail, not a guarantee that every browser or device can parse a file of that size. Available memory and GPU limits vary.

## Recommended interchange

Use self-contained GLB when possible. It packages scene resources into a single file and reduces missing-sidecar problems.

Loader capability references:
- [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
- [Three.js OBJLoader](https://threejs.org/docs/pages/OBJLoader.html)
- [Three.js STLLoader](https://threejs.org/docs/pages/STLLoader.html)
