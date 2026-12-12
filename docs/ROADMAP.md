# Roadmap

Status is based on committed code and verified checks, not on planned work.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Project brief, repository inspection and architecture decisions | Initial brief, architecture, decisions and contributor instructions completed; revisit when scope changes |
| 1 | SvelteKit shell and responsive 3D viewport | Implemented; type-check, tests and production build pass in CI; deployed to GitHub Pages |
| 2 | Reliable import validation and format-specific error handling | GLB, embedded GLTF, OBJ and STL parsing is centralised and tested; external GLTF resources and STEP/STP are explicitly rejected with guidance |
| 3 | Persistent IndexedDB model library | Implemented and verified: save, list, reopen and delete with unit tests |
| 4 | Viewer controls, model information and inspection tools | Basic geometry inspector implemented; lighting and measurement tools planned |
| 5 | PWA installability and offline behavior | Planned |
| 6 | Automated unit, browser and accessibility tests | IndexedDB, geometry inspector and model importer unit tests; browser automation and full-device accessibility checks planned |
| 7 | GitHub Pages release verification and mobile QA | GitHub Pages deployment verified; cross-device mobile QA remains |
| 8 | Maintenance, security review and release handover | Planned |

## Delivery rule

Each phase must have observable acceptance criteria, focused tests and a reviewed diff. Follow ForgeKit's [Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md) stages 7–10 and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md). Do not mark a phase complete solely because files have been generated.
