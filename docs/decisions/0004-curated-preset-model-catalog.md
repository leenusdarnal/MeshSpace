> **Status: Superseded on 1 January 2027 by [ADR 0005 — Built-in sample designs only](0005-built-in-samples-only.md).** This record is retained as the historical decision that led to the public catalogue; it no longer describes current product scope.

# 0004 — Curated preset model catalog and contribution workflow

- Status: Accepted
- Date: 2026-12-13

## Context

MeshSpace needs useful built-in examples without becoming a single-domain viewer. People must also be able to inspect their own private models without uploading them to a public service. The app is a static GitHub Pages deployment and must remain useful offline.

## Decision

### 1. Curated presets live in the repository

- Store shared, curated model assets in the dedicated `static/models/` directory. This is the deployed static asset folder named `models`; it is separate from application source code and from each user's private library.
- Keep a version-controlled catalog manifest at `static/models/catalog.json`. Each catalog entry identifies a stable slug, display name, short description, supported format, asset path, preview path (when available), file size and licence/attribution information.
- Store each preset's asset and preview under its own slug directory, for example `static/models/<slug>/model.glb` and `static/models/<slug>/preview.webp`.
- Curated presets must be self-contained files supported by the MeshSpace importer. GLB is preferred for presets because it packages geometry, materials and textures in one file. GLTF files with external resources and OBJ files requiring MTL sidecars are not eligible unless the importer is explicitly extended and tested.
- The app reads the catalog and presents presets as optional examples. Presets must be model-agnostic and may be grouped by useful categories; no one preset is the product identity or a forced first-run selection.

### 2. Personal uploads stay private and local

- The user can import their own supported model from the device.
- Personal uploads are stored in the existing browser-local IndexedDB library and can be reopened offline from that same browser profile/device, subject to browser storage availability.
- Personal uploads are never posted to GitHub, added to the public catalog, or sent to a MeshSpace server automatically.
- Keep the interface clear about the distinction between **Preset models** (public, repository-maintained) and **My models** (private, local to this browser).

### 3. Presets can be kept for offline viewing

- A person can explicitly mark a preset as available offline. Download the selected preset asset into a dedicated Cache Storage cache separate from the versioned app-shell cache.
- Do not precache every model by default; large model assets should not inflate the initial app install or first visit.
- Show truthful states such as available online, downloading, saved offline and unavailable. Support removing a cached preset and handle quota/write failures without breaking online viewing.
- A preset saved offline must reopen without a network connection after the app shell has been installed. App updates must not silently delete the dedicated model cache.
- Personal uploads continue to use IndexedDB; they do not need to be duplicated in Cache Storage.

### 4. Adding a public preset requires a GitHub pull request

- Users who want a model included in the shared preset catalog contribute it through a pull request to the MeshSpace repository. There is no in-app public upload endpoint.
- A model contribution PR adds the asset and preview under `static/models/<slug>/` and adds the matching entry to `static/models/catalog.json`.
- The PR must identify the model's origin and confirm that redistribution is permitted. Include the applicable licence and required creator/source attribution; do not submit private, confidential, or unlicensed files.
- CI/review should validate unique slugs and paths, manifest schema, supported self-contained format, configured asset-size limits, parser compatibility, and required licence/attribution metadata. A maintainer reviews and merges accepted contributions.
- The UI should link to a contribution guide and the repository's GitHub pull-request flow. It must not imply that a personal upload has been published merely because it appears in **My models**.

## Consequences

- The repository becomes the reviewed source of truth for shared presets; every addition or replacement is auditable in Git history and reviewed through a PR.
- The deployed static catalog works without an account, database or upload service.
- The catalog and each preset must respect the GitHub Pages `/MeshSpace` base path.
- Preset offline caching, catalog parsing and PR validation are new implementation work; this decision does not claim they are already implemented.
- Offline storage remains subject to browser quota and eviction. It is not a backup or cross-device sync service.
- A change to the local-first privacy boundary requires a separate, explicit decision.

## Acceptance criteria for implementation

1. The UI separates **Preset models** and **My models** and lets the user choose any available preset or import a personal file.
2. A personal upload remains in IndexedDB and can be reopened offline; no upload/network request is made with its bytes.
3. A preset can be explicitly saved for offline use, reports its cache state, and reopens offline after the app has been installed.
4. The preset catalog and model paths work on GitHub Pages under `/MeshSpace`.
5. A documented GitHub PR contribution path exists, and CI rejects malformed catalog entries, duplicate IDs, unsupported/external-resource assets, missing attribution/licence details and assets over the configured limit.
6. Tests cover online selection, offline preset reopen, local upload reopen, quota failure and invalid contribution metadata.
