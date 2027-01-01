import { describe, expect, it } from 'vitest';
import { shouldPrecacheAsset } from './service-worker-cache-policy';

describe('service worker precache policy', () => {
  it('defers the bundled wristwatch until its first successful load', () => {
    expect(shouldPrecacheAsset('models/wristwatch.glb')).toBe(false);
    expect(shouldPrecacheAsset('/MeshSpace/models/wristwatch.glb')).toBe(false);
  });

  it('keeps the app shell and other static assets in the precache', () => {
    expect(shouldPrecacheAsset('icons/meshspace-192.png')).toBe(true);
    expect(shouldPrecacheAsset('_app/immutable/entry/start.js')).toBe(true);
  });

  it('continues excluding the GitHub Pages marker file', () => {
    expect(shouldPrecacheAsset('.nojekyll')).toBe(false);
  });
});
