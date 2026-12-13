import { describe, expect, it, vi } from 'vitest';
import type { PresetModel } from './presets';
import {
  getPresetBytes,
  isPresetSavedOffline,
  PRESET_OFFLINE_CACHE_NAME,
  prunePresetCache,
  readPresetOffline,
  removePresetOffline,
  savePresetOffline
} from './preset-cache';

function createGlb(): ArrayBuffer {
  const source = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' } }));
  const jsonLength = Math.ceil(source.length / 4) * 4;
  const bytes = new ArrayBuffer(20 + jsonLength);
  const view = new DataView(bytes);
  const output = new Uint8Array(bytes);
  output.set(source, 20);
  output.fill(0x20, 20 + source.length);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, bytes.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  return bytes;
}

function createPreset(bytes = createGlb()): PresetModel {
  return {
    id: 'sample-cube',
    name: 'Sample Cube',
    description: 'A neutral sample model.',
    category: 'objects',
    format: 'glb',
    assetPath: 'static/models/sample-cube/model.glb',
    byteSize: bytes.byteLength,
    sourceUrl: 'https://example.org/sample-cube',
    creator: 'Example Creator',
    license: 'CC0-1.0',
    attribution: 'Created by Example Creator under CC0 1.0.',
    assetUrl: '/MeshSpace/models/sample-cube/model.glb'
  };
}

function createMemoryCache() {
  const entries = new Map<string, Response>();
  const cache = {
    match: vi.fn(async (request: RequestInfo | URL) => {
      const key = request instanceof Request ? request.url : String(request);
      return entries.get(key)?.clone();
    }),
    put: vi.fn(async (request: RequestInfo | URL, response: Response) => {
      const key = request instanceof Request ? request.url : String(request);
      entries.set(key, response.clone());
    }),
    delete: vi.fn(async (request: RequestInfo | URL) => {
      const key = request instanceof Request ? request.url : String(request);
      return entries.delete(key);
    }),
    keys: vi.fn(async () => [...entries.keys()].map((url) => new Request(url)))
  };
  const storage = {
    open: vi.fn(async (name: string) => {
      expect(name).toBe(PRESET_OFFLINE_CACHE_NAME);
      return cache as unknown as Cache;
    })
  };
  return { storage: storage as unknown as Pick<CacheStorage, 'open'>, cache, entries };
}

describe('curated preset offline cache', () => {
  it('uses a cache namespace that is not removed with versioned app-shell caches', () => {
    expect(PRESET_OFFLINE_CACHE_NAME).toBe('meshspace-preset-assets-v1');
    expect(PRESET_OFFLINE_CACHE_NAME.startsWith('meshspace-shell-')).toBe(false);
  });

  it('stores only a verified preset after an explicit save and reads it back', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();
    const fetcher = vi.fn(async () => new Response(bytes));

    await savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher,
      baseUrl: 'https://meshspace.example/MeshSpace/'
    });

    expect(fetcher).toHaveBeenCalledOnce();
    expect(memory.cache.put).toHaveBeenCalledOnce();
    expect(await isPresetSavedOffline(preset, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    })).toBe(true);

    const cached = await readPresetOffline(preset, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    });
    expect(cached).toEqual(bytes);
  });

  it('does not cache bytes when the catalogue byte size does not match', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    preset.byteSize += 1;
    const memory = createMemoryCache();

    await expect(savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    })).rejects.toThrow(/size does not match/i);
    expect(memory.cache.put).not.toHaveBeenCalled();
    expect(memory.entries.size).toBe(0);
  });

  it('does not write a preset when the download is aborted before it completes', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();
    const controller = new AbortController();
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.signal).toBe(controller.signal);
      controller.abort();
      return new Response(bytes);
    });

    await expect(savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher,
      baseUrl: 'https://meshspace.example/',
      signal: controller.signal
    })).rejects.toMatchObject({ name: 'AbortError' });

    expect(fetcher).toHaveBeenCalledOnce();
    expect(memory.cache.put).not.toHaveBeenCalled();
    expect(memory.entries.size).toBe(0);
  });

  it('rejects malformed GLB bytes before writing them to Cache Storage', async () => {
    const malformed = new ArrayBuffer(32);
    const preset = createPreset(malformed);
    const memory = createMemoryCache();

    await expect(savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(malformed),
      baseUrl: 'https://meshspace.example/'
    })).rejects.toThrow(/invalid GLB 2.0 header/i);
    expect(memory.cache.put).not.toHaveBeenCalled();
  });

  it('prefers a saved offline copy and does not issue a network request', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();
    await savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    });
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));

    const result = await getPresetBytes(preset, {
      cacheStorage: memory.storage,
      fetcher,
      baseUrl: 'https://meshspace.example/'
    });

    expect(result.source).toBe('offline');
    expect(result.bytes).toEqual(bytes);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fetches online without implicitly saving the preset', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();

    const result = await getPresetBytes(preset, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    });

    expect(result.source).toBe('network');
    expect(result.bytes).toEqual(bytes);
    expect(memory.cache.put).not.toHaveBeenCalled();
  });

  it('removes only the selected preset entry', async () => {
    const bytes = createGlb();
    const first = createPreset(bytes);
    const second = { ...first, id: 'sample-sphere', assetUrl: '/MeshSpace/models/sample-sphere/model.glb' };
    const memory = createMemoryCache();

    await savePresetOffline(first, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    });
    await savePresetOffline(second, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    });

    expect(await removePresetOffline(first, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    })).toBe(true);
    expect(await isPresetSavedOffline(first, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    })).toBe(false);
    expect(await isPresetSavedOffline(second, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    })).toBe(true);
  });

  it('prunes only presets that have been removed from the reviewed catalog', async () => {
    const bytes = createGlb();
    const retained = createPreset(bytes);
    const removed = {
      ...retained,
      id: 'removed-sphere',
      assetPath: 'static/models/removed-sphere/model.glb',
      assetUrl: '/MeshSpace/models/removed-sphere/model.glb'
    };
    const memory = createMemoryCache();
    const options = {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    };

    await savePresetOffline(retained, options);
    await savePresetOffline(removed, options);
    expect(await prunePresetCache([retained], options)).toBe(1);

    expect(await isPresetSavedOffline(retained, options)).toBe(true);
    expect(await isPresetSavedOffline(removed, options)).toBe(false);
  });

  it('preserves unrelated and cross-origin entries while pruning stale catalog assets', async () => {
    const bytes = createGlb();
    const retained = createPreset(bytes);
    const removed = {
      ...retained,
      id: 'removed-sphere',
      assetPath: 'static/models/removed-sphere/model.glb',
      assetUrl: '/MeshSpace/models/removed-sphere/model.glb'
    };
    const memory = createMemoryCache();
    const options = {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/MeshSpace/'
    };

    await savePresetOffline(retained, options);
    await savePresetOffline(removed, options);
    memory.entries.set(
      'https://meshspace.example/MeshSpace/icons/meshspace.svg',
      new Response('app icon')
    );
    memory.entries.set(
      'https://cdn.example/models/foreign/model.glb',
      new Response('foreign cache entry')
    );

    expect(await prunePresetCache([retained], options)).toBe(1);
    expect(memory.entries.has('https://meshspace.example/MeshSpace/models/sample-cube/model.glb')).toBe(true);
    expect(memory.entries.has('https://meshspace.example/MeshSpace/models/removed-sphere/model.glb')).toBe(false);
    expect(memory.entries.has('https://meshspace.example/MeshSpace/icons/meshspace.svg')).toBe(true);
    expect(memory.entries.has('https://cdn.example/models/foreign/model.glb')).toBe(true);
  });

  it('reports Cache Storage quota failures with actionable guidance', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();
    memory.cache.put.mockRejectedValueOnce(Object.assign(new Error('full'), { name: 'QuotaExceededError' }));

    await expect(savePresetOffline(preset, {
      cacheStorage: memory.storage,
      fetcher: async () => new Response(bytes),
      baseUrl: 'https://meshspace.example/'
    })).rejects.toThrow(/storage is full.*offline presets/i);
  });

  it('removes a corrupt saved copy instead of using it', async () => {
    const bytes = createGlb();
    const preset = createPreset(bytes);
    const memory = createMemoryCache();
    const url = 'https://meshspace.example/MeshSpace/models/sample-cube/model.glb';
    memory.entries.set(url, new Response(new ArrayBuffer(10)));

    await expect(readPresetOffline(preset, {
      cacheStorage: memory.storage,
      baseUrl: 'https://meshspace.example/'
    })).rejects.toThrow(/saved offline copy was invalid and has been removed/i);
    expect(memory.cache.delete).toHaveBeenCalledOnce();
    expect(memory.entries.size).toBe(0);
  });
});
