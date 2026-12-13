import type { PresetModel } from './presets';

export const PRESET_OFFLINE_CACHE_NAME = 'meshspace-preset-assets-v1';

export interface PresetCacheOptions {
  cacheStorage?: Pick<CacheStorage, 'open'>;
  fetcher?: typeof fetch;
  baseUrl?: string;
  signal?: AbortSignal;
}

function getCacheStorage(options: PresetCacheOptions): Pick<CacheStorage, 'open'> {
  const storage = options.cacheStorage ?? globalThis.caches;
  if (!storage) {
    throw new Error('Offline preset storage is unavailable in this browser. Keep a local copy of the model file.');
  }
  return storage;
}

function getFetcher(options: PresetCacheOptions): typeof fetch {
  return options.fetcher ?? fetch;
}

function getRequestUrl(preset: PresetModel, options: PresetCacheOptions): string {
  const baseUrl = options.baseUrl ??
    (typeof location !== 'undefined' ? location.href : 'https://meshspace.invalid/');
  return new URL(preset.assetUrl, baseUrl).toString();
}

function validatePresetBytes(bytes: ArrayBuffer, preset: PresetModel): void {
  if (bytes.byteLength !== preset.byteSize) {
    throw new Error('The downloaded preset size does not match the catalogue. The file was not saved offline.');
  }

  if (bytes.byteLength < 20) {
    throw new Error('The preset is not a complete GLB file. It was not saved offline.');
  }

  const view = new DataView(bytes);
  const jsonLength = view.getUint32(12, true);
  if (
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== bytes.byteLength ||
    view.getUint32(16, true) !== 0x4e4f534a ||
    jsonLength < 2 ||
    jsonLength % 4 !== 0 ||
    jsonLength > bytes.byteLength - 20
  ) {
    throw new Error('The preset has an invalid GLB 2.0 header. It was not saved offline.');
  }

  let document: unknown;
  try {
    document = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonLength)).trim());
  } catch {
    throw new Error('The preset contains invalid GLB metadata. It was not saved offline.');
  }

  if (typeof document !== 'object' || document === null || Array.isArray(document)) {
    throw new Error('The preset contains invalid GLB metadata. It was not saved offline.');
  }

  const gltf = document as {
    asset?: { version?: string };
    buffers?: Array<{ uri?: string }>;
    images?: Array<{ uri?: string }>;
  };
  const externalBuffer = (gltf.buffers ?? []).some((buffer) =>
    typeof buffer.uri === 'string' && !buffer.uri.toLowerCase().startsWith('data:')
  );
  const externalImage = (gltf.images ?? []).some((image) =>
    typeof image.uri === 'string' && !image.uri.toLowerCase().startsWith('data:')
  );

  if (gltf.asset?.version !== '2.0' || externalBuffer || externalImage) {
    throw new Error('The preset must be a self-contained GLB 2.0 file. It was not saved offline.');
  }
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('Preset operation cancelled.');
    error.name = 'AbortError';
    throw error;
  }
}

function normalizeCacheError(cause: unknown): Error {
  if (cause instanceof Error && cause.name === 'QuotaExceededError') {
    return new Error('Browser storage is full. Remove other offline presets or free device storage, then try again.');
  }
  if (cause instanceof Error && (cause.name === 'SecurityError' || cause.name === 'NotAllowedError')) {
    return new Error('Browser storage is blocked. Check this site’s storage permissions and retry.');
  }
  return cause instanceof Error
    ? cause
    : new Error('Could not save this preset for offline use.');
}

async function openPresetCache(options: PresetCacheOptions): Promise<Cache> {
  try {
    return await getCacheStorage(options).open(PRESET_OFFLINE_CACHE_NAME);
  } catch (cause) {
    throw normalizeCacheError(cause);
  }
}

async function readFromCache(
  preset: PresetModel,
  options: PresetCacheOptions
): Promise<ArrayBuffer | undefined> {
  const cache = await openPresetCache(options);
  const url = getRequestUrl(preset, options);
  const response = await cache.match(url);
  if (!response) return undefined;

  try {
    const bytes = await response.arrayBuffer();
    validatePresetBytes(bytes, preset);
    return bytes;
  } catch (cause) {
    await cache.delete(url).catch(() => false);
    throw new Error(
      cause instanceof Error
        ? `The saved offline copy was invalid and has been removed. ${cause.message}`
        : 'The saved offline copy was invalid and has been removed. Download the preset again.'
    );
  }
}

/** Read a verified offline copy, or return undefined when the preset is not saved. */
export async function readPresetOffline(
  preset: PresetModel,
  options: PresetCacheOptions = {}
): Promise<ArrayBuffer | undefined> {
  return readFromCache(preset, options);
}

/** Download, verify and store one preset only after an explicit user action. */
export async function savePresetOffline(
  preset: PresetModel,
  options: PresetCacheOptions = {}
): Promise<void> {
  const cache = await openPresetCache(options);
  const url = getRequestUrl(preset, options);

  try {
    throwIfAborted(options.signal);
    const existing = await cache.match(url);
    if (existing) {
      try {
        validatePresetBytes(await existing.arrayBuffer(), preset);
        return;
      } catch {
        await cache.delete(url);
      }
    }

    throwIfAborted(options.signal);
    const response = await getFetcher(options)(preset.assetUrl, {
      headers: { Accept: 'model/gltf-binary' },
      cache: 'no-cache',
      signal: options.signal
    });
    if (!response.ok) {
      throw new Error(`Could not download this preset (HTTP ${response.status}).`);
    }

    const bytes = await response.arrayBuffer();
    validatePresetBytes(bytes, preset);
    throwIfAborted(options.signal);
    await cache.put(url, new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'model/gltf-binary',
        'Content-Length': String(bytes.byteLength)
      }
    }));
  } catch (cause) {
    throw normalizeCacheError(cause);
  }
}

/** Return a verified cached copy's availability without downloading anything. */
export async function isPresetSavedOffline(
  preset: PresetModel,
  options: PresetCacheOptions = {}
): Promise<boolean> {
  const bytes = await readFromCache(preset, options);
  return bytes !== undefined;
}

/**
 * Remove cached preset assets that are no longer present in the reviewed catalog.
 * This operates only inside MeshSpace's dedicated preset cache and never touches
 * the app-shell cache or the private IndexedDB library.
 */
export async function prunePresetCache(
  presets: PresetModel[],
  options: PresetCacheOptions = {}
): Promise<number> {
  const cache = await openPresetCache(options);
  const baseUrl = options.baseUrl ??
    (typeof location !== 'undefined' ? location.href : 'https://meshspace.invalid/');
  const expectedOrigin = new URL(baseUrl).origin;
  const retainedUrls = new Set(presets.map((preset) => getRequestUrl(preset, options)));
  const requests = await cache.keys();
  let removed = 0;

  for (const request of requests) {
    const url = new URL(request.url);
    const isCatalogPresetAsset =
      url.origin === expectedOrigin &&
      !url.search &&
      !url.hash &&
      /(?:^|\\/)models\\/[a-z0-9]+(?:-[a-z0-9]+)*\\/model\\.glb$/.test(url.pathname);

    // The namespace is owned by MeshSpace, but still preserve unrelated or
    // unexpected entries rather than treating every cache key as a preset.
    if (isCatalogPresetAsset && !retainedUrls.has(url.toString()) && await cache.delete(request)) {
      removed += 1;
    }
  }
  return removed;
}

/** Remove only this preset's entry; the app-shell cache and other presets remain untouched. */
export async function removePresetOffline(
  preset: PresetModel,
  options: PresetCacheOptions = {}
): Promise<boolean> {
  const cache = await openPresetCache(options);
  try {
    return await cache.delete(getRequestUrl(preset, options));
  } catch (cause) {
    throw normalizeCacheError(cause);
  }
}

/** Read a verified cached copy first; network bytes are returned but never cached implicitly. */
export async function getPresetBytes(
  preset: PresetModel,
  options: PresetCacheOptions = {}
): Promise<{ bytes: ArrayBuffer; source: 'offline' | 'network' }> {
  let cached: ArrayBuffer | undefined;
  try {
    cached = await readFromCache(preset, options);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '';
    const cacheUnavailable =
      message.includes('Offline preset storage is unavailable') ||
      message.includes('Browser storage is blocked') ||
      message.includes('Browser storage is full') ||
      message.includes('saved offline copy was invalid and has been removed');
    if (!cacheUnavailable) throw cause;
  }
  if (cached) return { bytes: cached, source: 'offline' };

  throwIfAborted(options.signal);
  const response = await getFetcher(options)(preset.assetUrl, {
    headers: { Accept: 'model/gltf-binary' },
    cache: 'no-cache',
    signal: options.signal
  });
  if (!response.ok) {
    throw new Error(`Could not download this preset (HTTP ${response.status}). If you need it offline, save it while connected first.`);
  }

  const bytes = await response.arrayBuffer();
  validatePresetBytes(bytes, preset);
  throwIfAborted(options.signal);
  return { bytes, source: 'network' };
}
