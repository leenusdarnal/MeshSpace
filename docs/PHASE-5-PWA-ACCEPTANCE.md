# Phase 5 — PWA shell and offline delivery acceptance

**Status:** Automated acceptance complete and merged in PR #109. Existing basic physical Android install/standalone/offline-app-shell checks are user-verified. Extended device checks remain tracked in Phase 10C.

## Installable application shell

- Relative manifest `id`, `start_url` and `scope` work under the GitHub Pages `/MeshSpace/` base path.
- Standalone display and display override are declared; orientation remains unrestricted.
- Standard 192px and 512px PNG icons and a scalable maskable vector icon exist.
- Browser theme metadata and manifest background/theme colors agree.
- The app shell advertises iOS/Android web-app metadata and provides an Install action only when the browser dispatches `beforeinstallprompt`.
- A failed install prompt is caught and explained through an accessible status message instead of an unhandled rejection.

## Service-worker cache boundary

- The worker intercepts only same-origin GET navigation, cacheable app assets, and the bundled wristwatch asset.
- Mutating requests, cross-origin requests, unrelated fetches and uncacheable media are not intercepted.
- Only successful same-origin basic responses are written to Cache Storage.
- Install precaches the versioned immutable shell, static assets (except the 1.2 MB first-use startup model), prerendered routes and app shell.
- The startup wristwatch is cached after its first successful same-origin fetch.
- Activation deletes older `meshspace-shell-*` versions and the retired preset cache but preserves the active shell and unrelated cache names.
- Navigation is network-first with cached-page/app-shell fallback. Same-origin application assets use cache-first behavior.

## Offline and private data

- The first successful online visit is required to install/control the service worker.
- After the startup model is successfully fetched online once, it remains available offline from the versioned shell cache.
- User-imported personal models remain in IndexedDB; the PWA regression checks they do not enter Cache Storage.
- Offline reload checks the `Offline` indicator; restoring network checks `Offline ready`.
- Existing browser tests reopen a saved personal model offline after app-shell reload.

## Evidence and test coverage

- `src/lib/pwa/pwa-assets.test.ts`: manifest identity, icon file existence, standalone metadata, base paths and theme metadata.
- `src/lib/pwa/service-worker-policy.test.ts`: same-origin/method/destination interception, response-cache eligibility and versioned cache cleanup.
- `e2e/workspace.spec.ts`: install accepted and rejected flows, offline status changes, startup asset cache, private-model cache exclusion, offline app-shell reload and IndexedDB saved-model reopen.
- `src/service-worker/index.ts`: uses the same pure request/cache policy tested by unit tests.
- `src/lib/components/OfflineStatus.svelte`: catches browser install prompt failures and exposes an accessible recovery message.

- PR verification [#53158617446](https://github.com/leenusdarnal/MeshSpace/actions/runs/53158617446): **19 unit-test files, 198 tests passed; 46 Playwright tests passed, 2 skipped; 0 production dependency vulnerabilities; Svelte/TypeScript 0 errors; production build passed.**
- Responsive screenshot artifact [#18409398098](https://github.com/leenusdarnal/MeshSpace/actions/runs/53158617446/artifacts/18409398098).
- PR [#109](https://github.com/leenusdarnal/MeshSpace/pull/109) merged to main.
- GitHub Pages deployment workflow [#53159191955](https://github.com/leenusdarnal/MeshSpace/actions/runs/53159191955) completed successfully.

## Explicitly not claimed

- A first-ever offline visit before service-worker installation/cache population is unsupported.
- Browser storage can be evicted or cleared and is not a backup or cross-device sync.
- Hosted Chromium does not substitute for physical Android force-close/airplane-mode startup with saved personal models, low-memory recovery or cache-eviction testing.
- The existing user-reported physical Android smoke test covered installation, standalone launch and basic offline shell use on POCO X5 Pro / Android 14 / Brave for Android. It did not cover every extended device scenario.

**Exit decision:** Automated PWA shell/install/offline acceptance is complete when CI passes. Extended physical-device checks remain separate Phase 10C acceptance.
