# Contributing a preset model

MeshSpace keeps curated public presets in `static/models/`. Personal models imported in the app remain private in the current browser profile; they are never published automatically.

A shared preset is added only through a reviewed pull request.

## Current public preset catalog

The public catalog contains 32 reviewed Kenney CC0-1.0 GLB presets. Model-level source, licence, attribution and conversion details are documented in [MODEL-CATALOG-SOURCES.md](MODEL-CATALOG-SOURCES.md). New public assets still require an explicit reviewed contribution; private imports in the browser's local library are never published automatically.

## Before preparing a contribution

1. Confirm that you created the model or have explicit permission to redistribute it.
2. Do not submit confidential, personal, client-owned or otherwise restricted files.
3. Prefer a self-contained GLB 2.0 file. The current preset validator accepts GLB only; external buffers and textures are rejected.
4. Keep the model reasonably small. Preset assets must not exceed the importer's 80 MiB source-file limit.
5. Record the original source URL, creator, licence identifier and the exact attribution required by that licence. A URL alone is not proof of redistribution rights.

## Repository layout

Use one stable lowercase kebab-case slug per model:

```text
static/models/
  catalog.json
  sample-cube/
    model.glb
    preview.webp
```

The preview is optional. If supplied, use the exact `preview.webp` path shown above.

## Catalog entry

Add an entry to `static/models/catalog.json`:

```json
{
  "schemaVersion": 1,
  "models": [
    {
      "id": "sample-cube",
      "name": "Sample Cube",
      "description": "A short, useful description of the model.",
      "category": "objects",
      "format": "glb",
      "assetPath": "static/models/sample-cube/model.glb",
      "previewPath": "static/models/sample-cube/preview.webp",
      "byteSize": 12345,
      "sourceUrl": "https://example.org/original-model",
      "creator": "Creator name",
      "license": "CC0-1.0",
      "attribution": "Exact attribution statement required by the licence."
    }
  ]
}
```

Replace all example values with accurate details. `byteSize` must equal the exact byte length of `model.glb`. Omit `previewPath` when no preview is included. Do not claim a licence or attribution that the source does not grant.

## Validate locally

Run:

```sh
npm run test:catalog
npm run validate:catalog
npm run format:check
npm run verify
```

The catalog checks enforce unique slugs, required metadata, HTTPS source URLs, the expected slug-based asset path, file-size agreement, a valid GLB 2.0 header and JSON chunk, and no external buffer/image references. These checks are necessary but do not replace human review of ownership, redistribution rights, licence compatibility, model quality, accessibility of the preview, or importer behavior.

## Pull request checklist

- [ ] I have the right to redistribute this model in the repository and deployed app.
- [ ] The source, creator, licence and required attribution are accurate.
- [ ] The asset is a self-contained GLB 2.0 file.
- [ ] The asset and optional preview use the documented slug directory.
- [ ] The catalog byte size matches the committed file.
- [ ] Catalog validation, formatting, unit/type checks and production build pass.
- [ ] I have opened the model in MeshSpace and checked its appearance and resource use.

Maintainers review every contribution before it becomes part of the public preset catalog. A personal upload in **My models** is not a public contribution.
