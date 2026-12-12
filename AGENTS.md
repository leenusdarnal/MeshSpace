# MeshSpace contributor instructions

MeshSpace is a general-purpose, mobile-first 3D model viewer. Do not turn the product into a jewellery-only tool. Keep the interface understandable on small touch screens and preserve the local-first data boundary.

## Required engineering reference

Follow the [ForgeKit Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md), [Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md) and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md) for every substantial change.

Before a substantial feature, apply ForgeKit's [Spec-Driven Development skill](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/spec-driven-development). For a failing check or unexpected behavior, apply [Debug and Verify](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/debug-and-verify). Use [Production Code Review](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/production-code-review) before release and [Threat Modeling](https://github.com/leenusdarnal/FORGEKIT/tree/main/skills/threat-modeling) for untrusted file parsing and storage.

## Before editing

1. Inspect the current branch, changed files, recent commits, tests, build scripts and deployment state.
2. Read the relevant project brief, architecture and decision records.
3. Separate confirmed requirements from assumptions and document material decisions.
4. Make one bounded, reviewable change at a time.
5. Add meaningful tests for new behavior and regression cases.
6. Run relevant local checks and inspect the full diff.
7. Inspect the actual GitHub Actions run before claiming CI success.

## Product and technical constraints

- Keep the viewer generic: GLB, GLTF, OBJ and STL are initial import formats, not the product identity.
- Use the approved SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js stack unless a documented decision changes it.
- Keep user model data local to the browser unless a future feature explicitly changes that data boundary with user approval.
- Validate file types and sizes before parsing. Treat model files and metadata as untrusted.
- Do not claim persistent storage, offline support, PWA installation or format compatibility until implemented and tested.
- Keep GitHub Pages base-path handling correct for `/MeshSpace`.
- Avoid unnecessary dependencies and server infrastructure.

## Completion report

Distinguish implemented and verified, implemented but not fully verified, blocked, and deferred work. Include exact checks and actual CI/deployment evidence. Never say a site is deployed or a feature works unless that state has been verified.
