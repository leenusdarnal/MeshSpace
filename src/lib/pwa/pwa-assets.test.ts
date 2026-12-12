import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const manifestPath = resolve(process.cwd(), 'static/manifest.webmanifest');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  theme_color: string;
  background_color: string;
  icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
};

describe('PWA manifest', () => {
  it('defines a standalone app with relative paths for GitHub Pages', () => {
    expect(manifest.name).toBe('MeshSpace — 3D Model Viewer');
    expect(manifest.short_name).toBe('MeshSpace');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
  });

  it('provides 192px and 512px raster icons plus a scalable vector fallback', () => {
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: './icons/meshspace-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any'
        }),
        expect.objectContaining({
          src: './icons/meshspace-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any'
        }),
        expect.objectContaining({
          src: './icons/meshspace.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any maskable'
        })
      ])
    );

    for (const icon of manifest.icons) {
      expect(existsSync(resolve(process.cwd(), 'static', icon.src.replace(/^\.\//, '')))).toBe(true);
    }
  });

  it('uses the same dark theme in the app shell and manifest', () => {
    expect(manifest.theme_color).toBe('#101114');
    expect(manifest.background_color).toBe('#101114');
  });
});
