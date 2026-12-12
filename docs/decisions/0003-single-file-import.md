# 0003 — Single-file model import boundary

- Status: Accepted
- Date: 2026-12-12

## Context

A first real-world test bundle includes a self-contained GLB, a quad-face OBJ, a binary STL and a STEP CAD solid. MeshSpace is a static, browser-only viewer and currently has no CAD kernel or multi-file upload workflow.

## Decision

- Use GLB as the preferred interchange format.
- Accept standalone GLTF only when buffer and image resources are embedded; reject external URLs and sidecars.
- Accept OBJ geometry but do not load MTL or texture sidecars.
- Accept ASCII and binary STL geometry.
- Recognize STEP/STP and display an actionable message, but defer direct STEP parsing until a CAD import engine, runtime size, browser performance and licensing have been reviewed.
- Validate non-empty files, the 80 MB limit and GLB 2.0 header before parsing.
- Parse into a new scene object first. Replace and dispose of the active model only after a successful parse.
- Release geometry, materials and textures when models are replaced.

## Consequences

- Users should export CAD solids to GLB, STL or OBJ for viewing in the current release.
- The viewer does not make promises about physical dimensions or units for formats that do not define them.
- Imported files remain browser-local and are treated as untrusted input.
- This policy avoids automatic network fetching of external GLTF and OBJ sidecars.

## Acceptance criteria

- Valid GLB, OBJ polygon faces and binary/ASCII STL produce renderable meshes.
- Invalid GLB headers, empty files, oversized files and external GLTF references fail with useful messages.
- STEP/STP is identified separately from unknown formats.
- A failed import does not remove the currently displayed model.
- Replacing a model releases its geometry, material and texture resources.

Reference: ForgeKit Make No Mistakes Standard, Quality Gates and Debug and Verify.
