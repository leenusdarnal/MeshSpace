# Roadmap

Status is based on committed code and verified checks, not on planned work.

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Project brief, repository inspection and architecture decisions | In progress |
| 1 | SvelteKit shell and responsive 3D viewport | Implemented; type-check and production build pass in CI |
| 2 | Reliable import validation and format-specific error handling | In progress |
| 3 | Persistent IndexedDB model library | Implemented; automated unit coverage added, CI verification pending |
| 4 | Viewer controls, model information and inspection tools | Basic geometry inspector implemented; lighting and measuring tools planned |
| 5 | PWA installability and offline behavior | Planned |
| 6 | Automated unit, browser and accessibility tests | Unit tests added for IndexedDB library; browser/a11y automation planned |
| 7 | GitHub Pages release verification and mobile QA | Blocked on successful CI/deployment |
| 8 | Maintenance, security review and release handover | Planned |

## Delivery rule

Each phase must have observable acceptance criteria, focused tests and a reviewed diff. Follow ForgeKit's [Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md) stages 7–10 and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md). Do not mark a phase complete solely because files have been generated.
