# MeshSpace contributor instructions

MeshSpace is a general-purpose, mobile-first 3D model viewer. Do not turn the product into a jewellery-only tool. Keep the interface understandable on small touch screens and preserve the local-first data boundary.

## Required engineering reference

Follow the [ForgeKit Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md), [Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md) and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md) for every substantial change.

MeshSpace's adoption status and control mapping are recorded in [ForgeKit adoption](docs/FORGEKIT-ADOPTION.md). Use the project-owned [design specification](DESIGN.md) for user-facing work, [Quality gates](docs/QUALITY-GATES.md) for verification and [Known failures and engineering lessons](docs/KNOWN-FAILURES.md) before changing affected code, dependencies or workflows.

For user-facing changes, read ForgeKit's [Agent Design Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/AGENT-DESIGN-GUIDE.md) alongside `DESIGN.md`. Inspect the actual affected routes, components, styles, responsive behavior and tests before editing. Reuse existing MeshSpace patterns. Update `DESIGN.md` only when an approved shared visual or interaction decision changes; do not create a competing design system or copy ForgeKit's site styling.

Before a substantial feature, apply ForgeKit's [Spec-Driven Development skill](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/spec-driven-development). For a failing check or unexpected behavior, apply ForgeKit's [Debug and Verify](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/debug-and-verify). Use [Production Code Review](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/production-code-review) before release and [Threat Modeling](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/threat-modeling) for untrusted file parsing and storage. Select only skills relevant to the task; do not claim a skill was loaded or invoked unless that actually occurred.

## Before editing

1. Inspect the current branch, changed files, recent commits, tests, build scripts and deployment state. Preserve unfamiliar or pre-existing changes.
2. Read the relevant project brief, architecture, decision records, design specification and known-failure entries.
3. Separate confirmed requirements from assumptions and document material decisions.
4. Make one bounded, reviewable change at a time.
5. Add meaningful tests for new behavior and regression cases, including relevant failure paths.
6. Run applicable baseline and conditional checks from [Quality gates](docs/QUALITY-GATES.md), then inspect the full diff.
7. Inspect the actual GitHub Actions run on the current PR head SHA before claiming CI success; verify deployment separately when in scope.
8. Stop and report when an action would cross an unresolved approval, data or security boundary.

## Product and technical constraints

- Keep the viewer generic: GLB, GLTF, OBJ and STL are initial import formats, not the product identity.
- Use the approved SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js stack unless a documented decision changes it.
- Keep user model data local to the browser unless a future feature explicitly changes that data boundary with user approval.
- Validate file types and sizes before parsing. Treat model files and metadata as untrusted.
- Do not claim persistent storage, offline support, PWA installation or format compatibility until implemented and tested.
- Keep GitHub Pages base-path handling correct for `/MeshSpace`.
- Avoid unnecessary dependencies and server infrastructure.
- Do not weaken required checks, suppress failures or add dependencies solely to work around a failing check.

## Completion report

Distinguish implemented and verified, implemented but not fully verified, blocked, and deferred work. Include exact commands and actual CI/deployment evidence. Never say a site is deployed or a feature works unless that state has been verified.
