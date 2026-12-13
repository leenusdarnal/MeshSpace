const PRESET_MODEL_ASSET_PATTERN = /(?:^|\/)models\/[^/]+\/(?:model\.glb|preview\.webp)$/;

/**
 * Preset binaries and thumbnails belong to the explicit user-selected preset
 * cache, never the versioned application-shell cache.
 */
export function isPresetModelAssetPath(pathname: string): boolean {
  return PRESET_MODEL_ASSET_PATTERN.test(pathname);
}
