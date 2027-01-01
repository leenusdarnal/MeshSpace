export const CACHEABLE_DESTINATIONS = new Set([
  "script",
  "style",
  "image",
  "font",
  "manifest",
]);

export const SHELL_CACHE_PREFIX = "meshspace-shell-";
export const LEGACY_PRESET_CACHE_NAME = "meshspace-preset-assets-v1";

export function shouldHandleServiceWorkerRequest(input: {
  method: string;
  requestOrigin: string;
  scopeOrigin: string;
  mode: string;
  destination: string;
  pathname: string;
  startupModelPath: string;
}): boolean {
  if (input.method !== "GET" || input.requestOrigin !== input.scopeOrigin) {
    return false;
  }

  return (
    input.mode === "navigate" ||
    input.pathname === input.startupModelPath ||
    CACHEABLE_DESTINATIONS.has(input.destination)
  );
}

export function shouldCacheResponse(
  status: number,
  responseType: string,
): boolean {
  return status >= 200 && status < 300 && responseType === "basic";
}

export function shouldDeleteCache(
  cacheName: string,
  activeCacheName: string,
): boolean {
  return (
    (cacheName.startsWith(SHELL_CACHE_PREFIX) &&
      cacheName !== activeCacheName) ||
    cacheName === LEGACY_PRESET_CACHE_NAME
  );
}
