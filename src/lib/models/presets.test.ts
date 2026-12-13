import { describe, expect, it, vi } from 'vitest';
import { loadPresetCatalog, parsePresetCatalog } from './presets';

function entry(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sample-cube',
    name: 'Sample Cube',
    description: 'A neutral sample model.',
    category: 'objects',
    format: 'glb',
    assetPath: 'static/models/sample-cube/model.glb',
    previewPath: 'static/models/sample-cube/preview.webp',
    byteSize: 1024,
    sourceUrl: 'https://example.org/sample-cube',
    creator: 'Example Creator',
    license: 'CC0-1.0',
    attribution: 'Created by Example Creator under CC0 1.0.',
    ...overrides
  };
}

describe('curated preset catalog', () => {
  it('resolves catalog, asset and preview URLs under the GitHub Pages base path', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({
      schemaVersion: 1,
      models: [entry()]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    const presets = await loadPresetCatalog(fetcher, (path) => `/MeshSpace/${path}`);

    expect(fetcher).toHaveBeenCalledWith('/MeshSpace/models/catalog.json', {
      headers: { Accept: 'application/json' },
      cache: 'no-cache'
    });
    expect(presets[0]).toMatchObject({
      assetUrl: '/MeshSpace/models/sample-cube/model.glb',
      previewUrl: '/MeshSpace/models/sample-cube/preview.webp',
      byteSize: 1024
    });
  });

  it('resolves root-hosted static assets without a duplicate slash', () => {
    const [preset] = parsePresetCatalog({ schemaVersion: 1, models: [entry()] });
    expect(preset?.assetUrl).toBe('/models/sample-cube/model.glb');
  });

  it('accepts a valid empty catalog before community assets are contributed', () => {
    expect(parsePresetCatalog({ schemaVersion: 1, models: [] })).toEqual([]);
  });

  it('rejects an unsupported schema version', () => {
    expect(() => parsePresetCatalog({ schemaVersion: 2, models: [] })).toThrow(/unsupported or invalid schema/i);
  });

  it('rejects duplicate IDs', () => {
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry(), entry()]
    })).toThrow(/duplicate id/i);
  });

  it('rejects path traversal and non-canonical asset paths', () => {
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry({ assetPath: 'static/models/../../private.glb' })]
    })).toThrow(/invalid asset path/i);
  });

  it('rejects external source URLs and unsupported formats', () => {
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry({ sourceUrl: 'javascript:alert(1)' })]
    })).toThrow(/invalid source URL/i);
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry({ format: 'obj' })]
    })).toThrow(/unsupported catalog format/i);
  });

  it('rejects oversized assets and incomplete attribution', () => {
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry({ byteSize: 80 * 1024 * 1024 + 1 })]
    })).toThrow(/invalid file size/i);
    expect(() => parsePresetCatalog({
      schemaVersion: 1,
      models: [entry({ attribution: ' ' })]
    })).toThrow(/invalid attribution/i);
  });

  it('reports catalog HTTP failures clearly', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 503 }));
    await expect(loadPresetCatalog(fetcher, (path) => `/MeshSpace/${path}`)).rejects.toThrow(/HTTP 503/);
  });

  it('reports malformed JSON clearly', async () => {
    const fetcher = vi.fn(async () => new Response('{broken', { status: 200 }));
    await expect(loadPresetCatalog(fetcher)).rejects.toThrow(/invalid JSON/i);
  });
});
