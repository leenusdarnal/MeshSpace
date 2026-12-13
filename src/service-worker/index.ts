import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { asset, resolve } from '$app/paths';
import { self } from '$app/service-worker';
import { isPresetModelAssetPath } from '../lib/pwa/preset-cache-boundary';

const CACHE_PREFIX = 'meshspace-shell-';
const CACHE_NAME = `${CACHE_PREFIX}${version}`;
const APP_SHELL = resolve('');
const PRECACHE_URLS = [
  ...new Set([
    ...immutable.map(({ path }) => resolve(path)),
    ...assets
      .filter(({ path }) => !path.endsWith('.nojekyll') && !isPresetModelAssetPath(path))
      .map(({ path }) => asset(path)),
    ...prerendered.map(({ path }) => resolve(path.replace(/^\/+/, ''))),
    APP_SHELL
  ])
];
const CACHEABLE_DESTINATIONS = new Set(['script', 'style', 'image', 'font', 'manifest']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Preset binaries and previews are intentionally excluded from the app-shell
  // cache. Only the dedicated user-selected preset cache may retain them.
  if (isPresetModelAssetPath(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          if (response.ok && response.type === 'basic') {
            try {
              await cache.put(request, response.clone());
            } catch {
              // Keep the live response usable if the browser's cache quota is exhausted.
            }
          }
          return response;
        } catch {
          const cachedPage = await cache.match(request, { ignoreSearch: true });
          if (cachedPage) return cachedPage;

          const appShell = await cache.match(APP_SHELL);
          if (appShell) return appShell;

          return new Response('MeshSpace is offline. Reconnect once to load the workspace.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      })()
    );
    return;
  }

  if (!CACHEABLE_DESTINATIONS.has(request.destination)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedAsset = await cache.match(request, { ignoreSearch: true });
      if (cachedAsset) return cachedAsset;

      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          try {
            await cache.put(request, response.clone());
          } catch {
            // Caching is best-effort; do not turn a successful network response into an error.
          }
        }
        return response;
      } catch {
        return new Response('This MeshSpace asset is not available offline.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })()
  );
});
