export const MAX_PRESET_BYTES = 80 * 1024 * 1024;

export interface PresetModel {
  id: string;
  name: string;
  description: string;
  category: string;
  format: 'glb';
  assetPath: string;
  previewPath?: string;
  byteSize: number;
  sourceUrl: string;
  creator: string;
  license: string;
  attribution: string;
  assetUrl: string;
  previewUrl?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string, id: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Preset "${id}" has invalid ${field} metadata.`);
  }
  return value.trim();
}

export type PresetAssetResolver = (path: string) => string;

const defaultAssetResolver: PresetAssetResolver = (path) => path.startsWith('/') ? path : `/${path}`;

function staticAssetUrl(assetPath: string, resolveAsset: PresetAssetResolver): string {
  return resolveAsset(assetPath.slice('static/'.length));
}

function parsePreset(value: unknown, resolveAsset: PresetAssetResolver): PresetModel {
  if (!isRecord(value)) throw new Error('The preset catalog contains an invalid model entry.');
  const id = requiredString(value.id, 'id', 'unknown');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error(`Preset "${id}" has an invalid identifier.`);
  }

  const name = requiredString(value.name, 'name', id);
  const description = requiredString(value.description, 'description', id);
  const category = requiredString(value.category, 'category', id);
  const creator = requiredString(value.creator, 'creator', id);
  const license = requiredString(value.license, 'license', id);
  const attribution = requiredString(value.attribution, 'attribution', id);
  const sourceUrl = requiredString(value.sourceUrl, 'sourceUrl', id);
  try {
    if (new URL(sourceUrl).protocol !== 'https:') throw new Error();
  } catch {
    throw new Error(`Preset "${id}" has an invalid source URL.`);
  }

  if (value.format !== 'glb') {
    throw new Error(`Preset "${id}" uses an unsupported catalog format.`);
  }
  if (!Number.isSafeInteger(value.byteSize) || (value.byteSize as number) <= 0 || (value.byteSize as number) > MAX_PRESET_BYTES) {
    throw new Error(`Preset "${id}" has an invalid file size.`);
  }

  const expectedAssetPath = `static/models/${id}/model.glb`;
  if (value.assetPath !== expectedAssetPath) {
    throw new Error(`Preset "${id}" has an invalid asset path.`);
  }

  let previewPath: string | undefined;
  if (value.previewPath !== undefined) {
    previewPath = `static/models/${id}/preview.webp`;
    if (value.previewPath !== previewPath) {
      throw new Error(`Preset "${id}" has an invalid preview path.`);
    }
  }

  return {
    id,
    name,
    description,
    category,
    format: 'glb',
    assetPath: expectedAssetPath,
    previewPath,
    byteSize: value.byteSize as number,
    sourceUrl,
    creator,
    license,
    attribution,
    assetUrl: staticAssetUrl(expectedAssetPath, resolveAsset),
    ...(previewPath ? { previewUrl: staticAssetUrl(previewPath, resolveAsset) } : {})
  };
}

export function parsePresetCatalog(value: unknown, resolveAsset: PresetAssetResolver = defaultAssetResolver): PresetModel[] {
  if (!isRecord(value) || value.schemaVersion !== 1 || !Array.isArray(value.models)) {
    throw new Error('The preset catalog has an unsupported or invalid schema.');
  }

  const seen = new Set<string>();
  return (value.models as unknown[]).map((entry) => {
    const preset = parsePreset(entry, resolveAsset);
    if (seen.has(preset.id)) throw new Error(`The preset catalog contains duplicate id "${preset.id}".`);
    seen.add(preset.id);
    return preset;
  });
}

export async function loadPresetCatalog(
  fetcher: typeof fetch = fetch,
  resolveAsset: PresetAssetResolver = defaultAssetResolver
): Promise<PresetModel[]> {
  const response = await fetcher(resolveAsset('models/catalog.json'), {
    headers: { Accept: 'application/json' },
    cache: 'no-cache'
  });
  if (!response.ok) {
    throw new Error(`The preset catalog could not be loaded (HTTP ${response.status}).`);
  }
  let document: unknown;
  try {
    document = await response.json();
  } catch {
    throw new Error('The preset catalog returned invalid JSON.');
  }
  return parsePresetCatalog(document, resolveAsset);
}
