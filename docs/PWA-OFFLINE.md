# PWA and offline behavior

## Scope

MeshSpace is a static, local-first 3D viewer. The PWA layer caches the application shell and same-origin application assets so the workspace can reopen after a successful online visit. It does not upload, copy or cache imported model files in the service-worker cache.

Saved models continue to live in the existing IndexedDB database, scoped to the same browser profile and device.

## Implementation

- `static/manifest.webmanifest` defines the installable standalone application. Relative `start_url` and `scope` keep it compatible with the GitHub Pages `/MeshSpace` subpath.
- `static/icons/meshspace-192.png` and `static/icons/meshspace-512.png` provide the standard install icon sizes; `static/icons/meshspace.svg` supplies a scalable maskable fallback.
- `src/service-worker/index.ts` uses SvelteKit 3's service-worker APIs to precache immutable build output, static assets and prerendered pages.
- Navigation is network-first and falls back to the cached app shell when the network is unavailable.
- Same-origin scripts, styles, images, fonts and the manifest are cache-first. Other origins and non-GET requests are not intercepted.
- Cache names include the SvelteKit deployment version. Activation removes only older MeshSpace shell caches and claims open clients.
- The header reports browser connectivity and whether a service worker controls the page. Where the browser exposes the install prompt, it offers an Install action.

## Data and security boundaries

- Imported model files remain in IndexedDB; the service worker does not intercept file imports or cache model bytes.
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

**Result:** desktop browser offline shell and saved-model round-trip passed. Android installation and standalone launch remain to be verified on a physical mobile device.

## Manual acceptance checks

1. Open the deployed GitHub Pages site online and wait until the header reports **Offline ready**.
2. Reload once while online to confirm the service worker controls the page.
3. Import and save a small supported model. Confirm it appears in the local library.
4. Disable network access, then reload the site. Confirm the application shell and starter viewer open.
5. Reopen the saved model and confirm orbit, zoom and view presets still work.
6. Restore network access and reload. Confirm the latest app shell is available and the browser reports online.
7. Install from the browser's install prompt where supported; launch the installed app and repeat the offline smoke test.
8. Inspect browser storage to confirm imported model data remains in IndexedDB rather than the Cache Storage service-worker cache.

The implementation is not considered fully released until the deployed offline and install flows have been manually verified on a mobile browser.
