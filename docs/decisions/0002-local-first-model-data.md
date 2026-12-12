# 0002 — Local-first model data

- Status: Accepted
- Date: 2026-12-12

## Context

3D models may be large or confidential. The first release should not require a cloud account or upload service.

## Decision

Process selected model files in the browser. Persistent storage, when implemented, should use browser-local storage (IndexedDB) and must communicate its device/origin scope and possible eviction to the user.

## Consequences

- Imported model files are persisted to IndexedDB in the current browser origin/profile.
- The library supports listing metadata, reopening a saved file and deleting a saved entry.
- Browser quota and eviction behavior varies; IndexedDB is not a backup.
- No server upload endpoint is included.
- Local storage must report quota and persistence failures honestly.
- Users should keep original model files elsewhere until backup/export behavior exists.
- Any future cloud sync or sharing feature requires a new data-boundary decision.

Reference: [ForgeKit Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md).
