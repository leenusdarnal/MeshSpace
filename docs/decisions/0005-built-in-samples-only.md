# 0005 — Built-in sample designs only

- **Status:** Accepted; narrowly amended by [ADR 0006 — Local CC0 first-run showcase model](0006-local-cc0-startup-showcase.md)
- **Date:** 1 January 2027
- **Supersedes:** [ADR 0004 — Curated preset model catalog and contribution workflow](0004-curated-preset-model-catalog.md)

## Context

The public preset catalogue, third-party model-source directory and preset-specific offline-storage workflow added browsing, external asset provenance, catalogue metadata, extra UI actions and additional cache lifecycle code. The product owner requested that all public preset models be removed and only the sample design experience remain.

## Decision

MeshSpace will provide:

- A single locally bundled CC0 first-run showcase model, as defined in ADR 0006.
- The existing optional built-in sample designs, loaded only when selected.
- User-controlled import of supported model files and the private, browser-local IndexedDB library.

MeshSpace will not provide a public preset catalogue, third-party model-source directory, in-app public model discovery, public model contribution workflow, catalogue preview thumbnails or preset-specific offline model cache. The one local CC0 startup showcase defined by ADR 0006 is a narrow exception to the previous blanket prohibition on bundled public model binaries; it is not discoverable or selectable as a catalogue item.

Personal imports remain private and device-local. They are not uploaded, placed in a shared catalogue or written into Cache Storage. The service worker continues to cache the application shell and same-origin application assets only. The retired preset Cache Storage namespace is deleted during service-worker activation; IndexedDB personal-model data is not affected.

The supported importer formats, file/resource validation, geometry inspection, viewer controls, built-in sample designs and PWA shell remain in scope.

## Consequences

- First-run startup stays small and requires no public model manifest or public model-binary requests.
- The Explore panel is a compact built-in sample selector rather than a model marketplace or catalogue.
- The runtime and CI no longer need catalogue parsing, public asset attribution checks, thumbnail validation, public source-directory code or selected-preset cache operations.
- Existing historic catalogue architecture and release records remain in Git history for traceability, but should not be treated as current product requirements.
- Adding any public model catalogue or external model discovery requires a new explicit product decision.

## Acceptance criteria

1. The first-run experience loads the single local CC0 wristwatch showcase without requesting a public model manifest, catalogue, or third-party model host.
2. Optional built-in sample designs remain available and load only when selected.
3. Sample selection does not add an entry to the private IndexedDB library.
4. Personal imports continue to support GLB, GLTF, OBJ and STL within existing validation/resource limits.
5. Personal imported model bytes remain local and can be reopened through the IndexedDB library, including the existing offline behavior.
6. Service-worker activation removes the retired preset cache namespace without deleting the app-shell cache or personal IndexedDB entries.
7. CI verifies the sample-only startup, sample selector, local import/library workflow, offline shell and responsive/accessibility behavior.
