import { version } from "$app/env";
import { assets, immutable, prerendered } from "$app/manifest";
import { asset, resolve } from "$app/paths";
import { self } from "$app/service-worker";
import { shouldPrecacheAsset } from "../lib/models/service-worker-cache-policy";
import {
  shouldCacheResponse,
  shouldDeleteCache,
  shouldHandleServiceWorkerRequest,
  CACHEABLE_DESTINATIONS,
  SHELL_CACHE_PREFIX,
} from "../lib/pwa/service-worker-policy";

const CACHE_NAME = `${SHELL_CACHE_PREFIX}${version}`;
const APP_SHELL = resolve("");
const PRECACHE_URLS = [
  ...new Set([
    ...immutable.map(({ path }) => resolve(path)),
    ...assets
      // The 1.2 MB startup model is cached on first use instead of delaying
      // service-worker installation and shell activation.
      .filter(({ path }) => shouldPrecacheAsset(path))
      .map(({ path }) => asset(path)),
    ...prerendered.map(({ path }) => resolve(path.replace(/^\/+/, ""))),
    APP_SHELL,
  ]),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all([
        ...cacheNames
          .filter((name) => shouldDeleteCache(name, CACHE_NAME))
          .map((name) => caches.delete(name)),
      ]);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const wristwatchAsset = new URL(
    asset("models/wristwatch.glb"),
    self.location.origin,
  );

  if (
    !shouldHandleServiceWorkerRequest({
      method: request.method,
      requestOrigin: url.origin,
      scopeOrigin: self.location.origin,
      mode: request.mode,
      destination: request.destination,
      pathname: url.pathname,
      startupModelPath: wristwatchAsset.pathname,
    })
  )
    return;
  if (url.pathname === wristwatchAsset.pathname) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedModel = await cache.match(request, { ignoreSearch: true });
        if (cachedModel) return cachedModel;

        try {
          const response = await fetch(request);
          if (shouldCacheResponse(response.status, response.type)) {
            try {
              await cache.put(request, response.clone());
            } catch {
              // A successful model load must remain usable if cache quota is exhausted.
            }
          }
          return response;
        } catch {
          return new Response(
            "The bundled sample model is not available offline yet.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            },
          );
        }
      })(),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          if (shouldCacheResponse(response.status, response.type)) {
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

          return new Response(
            "MeshSpace is offline. Reconnect once to load the workspace.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            },
          );
        }
      })(),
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
        if (shouldCacheResponse(response.status, response.type)) {
          try {
            await cache.put(request, response.clone());
          } catch {
            // Caching is best-effort; do not turn a successful network response into an error.
          }
        }
        return response;
      } catch {
        return new Response("This MeshSpace asset is not available offline.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })(),
  );
});
