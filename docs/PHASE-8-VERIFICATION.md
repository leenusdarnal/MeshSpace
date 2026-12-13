# Phase 8 — Import safety verification

## Current implementation slice

This branch adds embedded image resource preflight before Three.js GLTFLoader parsing.

- PNG and JPEG image dimensions are read from bounded headers without decoding image pixels.
- GLTF data-URI images are inspected directly.
- GLB images stored in buffer views are inspected using validated buffer-view offsets and lengths.
- Data-URI resources are size-bounded before base64 or percent decoding.
- MIME types are checked against PNG/JPEG signatures.
- Each image is limited to 8,192 px per dimension and 16,777,216 pixels.
- Aggregate embedded images are limited to 24,000,000 pixels, 128 MiB estimated RGBA8 plus mipmap memory, and 128 images.

These are conservative client-side preflight budgets, not exact GPU accounting or a sandbox. The browser image decoder may allocate additional temporary memory.

## Tests added

- Embedded PNG data URI accepted.
- Embedded JPEG data URI accepted.
- PNG in a GLB buffer view accepted.
- Oversized dimensions rejected.
- Malformed and truncated PNG header rejected.
- MIME/content mismatch rejected.
- Out-of-bounds GLB image buffer view rejected.
- Missing buffer payload rejected.
- Unsupported image format rejected.
- Aggregate texture pixel/memory budget rejected.
- JPEG without a supported frame header rejected.

## Validation status

This document is updated in the implementation PR. Automated test, type-check, formatting, production build and Playwright results must be taken from the actual GitHub Actions run for the PR head commit. No manual physical Android low-memory test is claimed here.

## Remaining Phase 8 work

- Worker-based parsing for supported formats where loader APIs permit.
- Cancellation and stale-job protection.
- Honest import progress/stage reporting.
- Failure recovery and resource cleanup regressions.
- Additional malformed and compressed fixtures.
- Production bundle-size and representative-model performance measurements.
- Physical Android low-memory smoke test.
