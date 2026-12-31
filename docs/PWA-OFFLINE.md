# PWA and offline behavior

## Scope

MeshSpace is a static, local-first 3D viewer. The PWA layer caches the application shell and same-origin application assets so the workspace can reopen after a successful online visit. Personal model imports remain private in IndexedDB. Public catalog presets may be stored separately in Cache Storage only after the user explicitly selects **Save offline**.

## Implementation

- `static/manifest.webmanifest` defines the installable standalone application. Relative `start_url` and `scope` keep it compatible with the GitHub Pages `/MeshSpace` subpath.
- `static/icons/meshspace-192.png` and `static/icons/meshspace-512.png` provide the standard install icon sizes; `static/icons/meshspace.svg` supplies a scalable maskable fallback.
- `src/service-worker/index.ts` uses SvelteKit 3's service-worker APIs to precache immutable build output, static assets and prerendered pages. It deliberately excludes `models/<slug>/model.glb` and `models/<slug>/preview.webp` from app-shell precaching and generic runtime caching.
- The neutral procedural starter model does not require a model-file request. Curated GLB files are fetched only when a user opens a preset; the default app-shell installation does not fetch or cache the catalogue's model binaries. The first six preset cards render immediately, more are disclosed in batches, and the third-party source directory remains collapsed until opened.
- Navigation is network-first and falls back to the cached app shell when the network is unavailable.
- Same-origin scripts, styles, images, fonts and the manifest are cache-first. Other origins and non-GET requests are not intercepted.
- App-shell cache names include the SvelteKit deployment version. Activation removes only older `meshspace-shell-*` caches and claims open clients. The separate `meshspace-preset-assets-v1` cache is deliberately outside that cleanup prefix and survives app-shell updates.
- The header reports browser connectivity and whether a service worker controls the page. Where the browser exposes the install prompt, it offers an Install action.

## Data and security boundaries

- Personal imported model files remain in IndexedDB; they are never sent to the repository, uploaded or put in Cache Storage.
- A user may explicitly save one public catalog GLB for offline viewing. `src/lib/models/preset-cache.ts` checks exact catalog byte size, GLB 2.0 structure and self-contained buffer/image metadata before storing it under its same-origin asset URL in `meshspace-preset-assets-v1`.
- Preset open checks the dedicated cache first, then uses the network without caching implicitly. **Remove offline** deletes only the selected preset. Catalog pruning removes only stale same-origin `models/<slug>/model.glb` entries; unrelated cache keys and cross-origin entries are preserved. Preview images are not part of the offline preset cache.
- Cache Storage quota failures produce actionable guidance. Browser storage can still be cleared or evicted; saved presets are convenience copies, not backups.
- No remote account, upload endpoint, analytics or sync service is introduced.
- Browser storage may be cleared or evicted. Offline support is not a backup and does not provide cross-device access.
- The first successful online visit is required to install the service worker and populate its precache.
- A browser with WebGL disabled or unsupported cannot render 3D models offline or online.

## Deployment QA record (12 December 2026)

A controlled browser acceptance test was run against the deployed GitHub Pages app at `https://leenusdarnal.github.io/MeshSpace/` after deployment run #90:

- Confirmed the active service worker controlled the `/MeshSpace/` page.
- Generated a disposable 604-byte GLB v2 triangle entirely in browser memory and imported it through the existing file input; the library displayed one saved model and IndexedDB contained the matching record.
- Enabled Chrome DevTools Protocol offline emulation, reloaded the app, and confirmed the cached shell remained usable.
- Reopened the saved GLB from the IndexedDB library while offline; the viewer reported one mesh, three vertices and one triangle.
- Restored connectivity, removed the disposable fixture, reloaded, and verified the library and IndexedDB record count returned to zero.
- No upload, install, repository modification or remote resource modification was performed.

**Result:** desktop browser offline shell and saved-model round-trip passed.

## Physical Android PWA smoke verification — 13 December 2026

The user manually verified the deployed app on a physical device and confirmed all three checks:

- Device: **POCO X5 Pro**.
- Operating system: **Android 14**.
- Browser: **Brave for Android**, latest version installed from Google Play Store.
- [x] Installed MeshSpace from the deployed GitHub Pages origin using the browser's supported install flow.
- [x] Confirmed the installed app launches independently in standalone display mode.
- [x] Confirmed the installed app opens and is usable offline after installation (app-shell/offline navigation check).

This is user-reported device evidence, recorded as such; it is not independently captured by hosted CI. The checks below are not implied by this smoke test and remain open: saved personal-model reopen after force-close, airplane-mode app startup and model-library round-trip, selected preset offline behavior/removal, touch interaction coverage, low-memory recovery and performance. PR #62 separately adds an automated browser check that reopens a saved personal model with network access disabled while the app remains loaded; this does not close the physical-device checks.

## Manual acceptance checks

1. Open the deployed GitHub Pages site online and wait until the header reports **Offline ready**.
2. Reload once while online to confirm the service worker controls the page.
3. Import and save a small supported model. Confirm it appears in the local library.
4. Disable network access, then reload the site. Confirm the application shell and starter viewer open.
5. Reopen the saved model and confirm orbit, zoom and view presets still work.
6. Restore network access and reload. Confirm the latest app shell is available and the browser reports online.
7. Install from the browser's install prompt where supported; launch the installed app and repeat the offline smoke test.
8. Confirm personal imports remain only in IndexedDB. For public presets, explicitly save one offline, verify only its GLB appears in `meshspace-preset-assets-v1` (not the shell cache), reopen it offline, remove it and verify the dedicated entry is gone.

The three basic physical Android checks above are complete. The extended device acceptance checks remain necessary before the full mobile release acceptance is considered complete.

## Latest deployment verification — 13 December 2026

The post-merge GitHub Pages deployment for commit `0c9f350922c2a81b7e7501656312916b75550062` completed successfully in workflow [#49119716004](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119716004). The matching main verification workflow [#49119715983](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119715983) passed formatting, production dependency audit, catalog validation, unit/type checks, production build and the desktop/mobile/accessibility browser suite.

Hosted checks do not replace extended physical-device testing, including saved-model and preset offline behavior, low-memory recovery, touch interaction and performance measurements.

## Automated personal-library offline regression — 13 December 2026

Merged PR #62 extends the Playwright personal-library test to disable network access after a private GLB has been saved and opened once, then reopen the same model through the library UI. The test verifies the local-library success message and selected model heading before restoring connectivity and removing the fixture.

PR verification [#49126379132](https://github.com/leenusdarnal/MeshSpace/actions/runs/49126379132) passed the complete workflow. The change merged to `main` as `7051d9a16d7b02b464cd71f2a6a7e00f398487b1`.

This proves the already-loaded app can read the saved model from IndexedDB without network access. It does not prove offline force-close/relaunch, airplane-mode startup, or physical Android saved-model behavior.

## Personal-model offline reload and network-boundary regressions — 13 December 2026

PR #64 adds an automated controlled-offline reload test. The test imports a disposable private GLB, confirms that the service worker controls the page, disables network access, reloads the app shell, and opens the saved model from IndexedDB. PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058), post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670) passed.

PR #65 adds a separate browser regression that observes outbound requests during private-model import/save and asserts that no POST, PUT or PATCH request is made. PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395), post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791) passed.

**Evidence boundary:** the reload regression starts after service-worker control has been established; it is not a physical Android force-close/relaunch test or first-visit offline startup test. The mutation-request assertion covers POST/PUT/PATCH during the exercised import/save flow, not every conceivable exfiltration mechanism. The Android user's previously reported installation, standalone launch and app-shell offline checks remain distinct from these CI results.
