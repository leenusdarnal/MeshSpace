# PWA and offline behavior

## Scope

MeshSpace is a static, local-first 3D viewer. The PWA layer caches the application shell and same-origin application assets so the workspace can reopen after a successful online visit. Personal model imports remain private in IndexedDB. The application does not provide a public model catalogue or store imported models in Cache Storage.

## Implementation

- `static/manifest.webmanifest` defines the installable standalone application. Relative `start_url` and `scope` keep it compatible with the GitHub Pages `/MeshSpace` subpath.
- `static/icons/meshspace-192.png` and `static/icons/meshspace-512.png` provide the standard install icon sizes; `static/icons/meshspace.svg` supplies a scalable maskable fallback.
- `src/service-worker/index.ts` uses SvelteKit 3 service-worker APIs to precache immutable build output, static assets and prerendered pages. The 1.2 MB bundled wristwatch GLB is deliberately excluded from install precache and cached on its first successful same-origin fetch; it is then available offline.
- The neutral procedural starter model does not require a model-file request. Optional built-in sample geometry is loaded only after the user selects that sample.
- Navigation is network-first and falls back to the cached app shell when the network is unavailable.
- Same-origin scripts, styles, images, fonts and the manifest are cache-first. Other origins and non-GET requests are not intercepted.
- App-shell cache names include the SvelteKit deployment version. Activation removes older `meshspace-shell-*` caches and the retired `meshspace-preset-assets-v1` cache, then claims open clients.
- The header reports browser connectivity and whether a service worker controls the page. Where the browser exposes the install prompt, it offers an Install action.

## Data and security boundaries

- Personal imported model files remain in IndexedDB; they are never sent to the repository, uploaded or put in Cache Storage.
- Built-in samples are application code, not a shared model library. They do not create remote model requests or write public model binaries into browser storage.
- The service worker caches application assets, including the single bundled startup wristwatch after first use. User-imported personal model files are stored only in IndexedDB and are never put in Cache Storage; no public model-download cache is created.
- Browser storage may be cleared or evicted. Offline support is not a backup and does not provide cross-device access.
- The first successful online visit is required to install the service worker and populate its precache.
- A browser with WebGL disabled or unsupported cannot render 3D models offline or online.
- No remote account, upload endpoint, analytics or sync service is introduced.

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

This is user-reported device evidence, recorded as such; it is not independently captured by hosted CI. Saved personal-model reopen after force-close, airplane-mode app startup and model-library round-trip, touch interaction, low-memory recovery and performance remain separate checks. PR #62 adds an automated browser check that reopens a saved personal model with network access disabled while the app remains loaded; this does not close the physical-device checks.

## Manual acceptance checks

1. Open the deployed GitHub Pages site online and wait until the header reports **Offline ready**.
2. Reload once while online to confirm the service worker controls the page.
3. Import and save a small supported model. Confirm it appears in the local library.
4. Disable network access, then reload the site. Confirm the application shell and starter viewer open.
5. Reopen the saved model and confirm orbit, zoom and camera views still work.
6. Restore network access and reload. Confirm the latest app shell is available and the browser reports online.
7. Install from the browser's install prompt where supported; launch the installed app and repeat the offline smoke test.
8. Confirm personal imports remain only in IndexedDB and are not copied into the app-shell cache.

The three basic physical Android checks above are complete. Extended device acceptance remains necessary before full mobile release acceptance is considered complete.

## Latest automated personal-library offline evidence — 13 December 2026

Merged PR #62 extends the Playwright personal-library test to disable network access after a private GLB has been saved and opened once, then reopen the same model through the library UI. The test verifies the local-library success message and selected model heading before restoring connectivity and removing the fixture.

PR verification [#49126379132](https://github.com/leenusdarnal/MeshSpace/actions/runs/49126379132) passed the complete workflow. The change merged to `main` as `7051d9a16d7b02b464cd71f2a6a7e00f398487b1`.

This proves the already-loaded app can read the saved model from IndexedDB without network access. It does not prove offline force-close/relaunch, airplane-mode startup or physical Android saved-model behavior.

## Personal-model offline reload and network-boundary regressions — 13 December 2026

PR #64 adds an automated controlled-offline reload test. The test imports a disposable private GLB, confirms that the service worker controls the page, disables network access, reloads the app shell, and opens the saved model from IndexedDB. PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058), post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670) passed.

PR #65 adds a separate browser regression that observes outbound requests during private-model import/save and asserts that no POST, PUT or PATCH request is made. PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395), post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791) passed.

**Evidence boundary:** the reload regression starts after service-worker control has been established; it is not a physical Android force-close/relaunch test or first-visit offline startup test. The mutation-request assertion covers POST/PUT/PATCH during the exercised import/save flow, not every conceivable exfiltration mechanism. The Android user's previously reported installation, standalone launch and app-shell offline checks remain distinct from these CI results.

## Phase 3 private-library resilience acceptance — 1 January 2027

The Phase 3 private-library flow has automated acceptance for these scenarios:

- A supported user model is saved in IndexedDB with metadata and original bytes, listed, reopened and removed.
- A private saved model and the bundled startup wristwatch are available after an app-shell reload with network disabled, provided the service worker had already been installed/controlled and the model had been successfully fetched online once.
- The personal import/save regression observes no POST, PUT or PATCH and no request containing the fixture payload.
- When IndexedDB access throws a browser-policy `SecurityError`, the viewer still imports the selected model for the current session and displays a clear local-save warning.
- When a saved row has disappeared in another tab, opening it refreshes the list, reports that the record is unavailable, and keeps the currently displayed model.
- A database connection invalidated by another context deleting the database is discarded; subsequent operations reopen the local database rather than reusing the closed connection.
- Quota failures and aborted save/list/get/delete transactions have unit coverage and preserve recoverable storage state.

**Limits:** IndexedDB is origin/profile-local, is not a backup and may be cleared or evicted by the browser/OS. These tests do not claim first-ever offline launch, cross-device sync, physical Android force-close or airplane-mode relaunch, or low-memory behavior. Those checks remain separate Phase 10C device acceptance.

## Phase 5 PWA shell and offline delivery — expanded automated acceptance

Automated regression coverage is complete in PR #109 (198 unit tests and 46 browser tests passed; 2 skipped). Coverage includes:

- Manifest install identity, relative GitHub Pages scope/start URL, standalone display modes, orientation, categories, real 192/512 raster icons plus vector fallback, and browser/manifest theme-color consistency.
- Service-worker interception only for same-origin GET navigation, app assets, and the bundled startup model. POST/PUT/PATCH, cross-origin requests, unrelated fetches and non-cacheable media bypass the worker.
- Only successful same-origin basic responses are added to Cache Storage; failed and opaque responses are not persisted.
- Activation cleanup deletes stale `meshspace-shell-*` versions and the retired public-preset cache while preserving the active version and unrelated caches.
- Install-prompt accepted state and failed-prompt accessible error handling.
- Offline connectivity indicator on offline reload and return to the service-worker-controlled online-ready state.
- First-use wristwatch asset is present in the versioned shell Cache Storage after successful online load; a private user-imported GLB remains in IndexedDB and is absent from Cache Storage.
- Existing offline app-shell reload and saved-model reopen tests continue to run.

The service-worker policy is shared by the worker implementation and pure unit tests to keep cache boundaries explicit and regression-testable.

**Device evidence boundary:** manual Android installation, standalone launch and basic offline app-shell use were user-verified previously on POCO X5 Pro / Android 14 / Brave for Android. This automated suite does not claim physical-device force-close/airplane-mode restart with saved personal models, low-memory recovery or browser cache-eviction behavior.
