# Phase 3 — Private local model library acceptance

**Status:** Automated acceptance complete. Physical-device acceptance remains tracked separately in Phase 10C.

## Product boundary

Personal models are stored in IndexedDB under the MeshSpace browser origin/profile. They are not uploaded, synced, included in the service-worker app-shell cache or shared across devices. Browser storage may be cleared or evicted, so users should retain original source files as backups.

The library supports supported-format model save, list, reopen and two-step deletion. If IndexedDB is blocked or unavailable, a model can still be imported and viewed for the current session, but cannot be saved locally.

## Reliability acceptance

- Save/list/reopen/delete are covered by unit and Playwright tests.
- Quota failures and aborted IndexedDB transactions are surfaced and do not leave phantom entries.
- A missing record removed in another tab is detected; the list refreshes and the active scene remains intact.
- A database connection invalidated by a cross-context database deletion is closed and its cached connection promise cleared; the next operation opens a fresh database.
- IndexedDB SecurityError/unavailable mode preserves session-only import and gives the user a save warning.
- Personal import/save network regression observes no outbound POST, PUT or PATCH and no request carrying fixture content.

## Offline acceptance

After the first successful online visit, service-worker control and a successful first fetch of the bundled wristwatch asset:

- the app shell reloads with network disabled;
- the bundled startup wristwatch is served from same-origin Cache Storage;
- the saved personal model is read from IndexedDB and reopened offline;
- online state can be restored and the disposable test record removed.

The private personal model itself is not written to Cache Storage. Only the one bundled startup asset is cached there on first successful use.

## Evidence

The following tests and checks implement this acceptance:

- `src/lib/models/library.test.ts`: metadata isolation, byte persistence, list ordering, delete, format/empty/size rejection, quota error normalization, transaction abort recovery, and cross-tab database reconnection.
- `e2e/workspace.spec.ts`: save/reopen/delete, offline app-shell reload with startup wristwatch and personal model, no-upload request inspection, IndexedDB-blocked session-only import, stale-entry recovery, built-in sample separation and storage UI.
- `src/service-worker/index.ts` and `src/lib/models/service-worker-cache-policy.test.ts`: app-shell precache policy and first-use startup-model cache path.

## Explicitly not claimed

- IndexedDB is not a durable backup and does not sync to another browser, device or user profile.
- No first-ever offline visit is possible before the service worker/app shell has been installed from a successful online visit.
- Hosted Playwright is not a substitute for physical Android force-close/airplane-mode saved-model relaunch, low-memory recovery, or device-specific storage eviction tests.
- No broad guarantee against every possible future network-exfiltration path is inferred from the targeted no-mutation/no-fixture-request regression.

**Exit decision:** Phase 3's local-library implementation and automated acceptance are complete when the current branch passes full verification. Physical-device checks remain an explicitly separate acceptance item.
