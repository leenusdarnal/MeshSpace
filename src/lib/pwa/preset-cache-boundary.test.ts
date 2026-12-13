import { describe, expect, it } from 'vitest';
import { isPresetModelAssetPath } from './preset-cache-boundary';

describe('preset asset cache boundary', () => {
  it('identifies model binaries under a GitHub Pages base path', () => {
    expect(isPresetModelAssetPath('/MeshSpace/models/sample-cube/model.glb')).toBe(true);
  });

  it('identifies optional model previews without matching other images', () => {
    expect(isPresetModelAssetPath('/MeshSpace/models/sample-cube/preview.webp')).toBe(true);
    expect(isPresetModelAssetPath('/MeshSpace/models/sample-cube/thumbnail.png')).toBe(false);
  });

  it('keeps the catalog manifest in the application-shell cache', () => {
    expect(isPresetModelAssetPath('/MeshSpace/models/catalog.json')).toBe(false);
  });

  it('does not match paths outside the models directory', () => {
    expect(isPresetModelAssetPath('/MeshSpace/icons/meshspace.svg')).toBe(false);
    expect(isPresetModelAssetPath('/MeshSpace/models/model.glb')).toBe(false);
  });
});
