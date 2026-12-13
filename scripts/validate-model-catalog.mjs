import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_PRESET_BYTES = 80 * 1024 * 1024;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message) {
  throw new Error(`Preset catalog validation failed: ${message}`);
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateGlbHeader(buffer, label) {
  if (buffer.byteLength < 20) fail(`${label} is not a complete GLB file.`);
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== buffer.byteLength
  ) fail(`${label} has an invalid GLB 2.0 header or length.`);

  const jsonLength = view.getUint32(12, true);
  if (
    view.getUint32(16, true) !== 0x4e4f534a ||
    jsonLength < 2 ||
    jsonLength % 4 !== 0 ||
    jsonLength > buffer.byteLength - 20
  ) fail(`${label} has an invalid GLB JSON chunk.`);

  let document;
  try {
    document = JSON.parse(new TextDecoder().decode(
      new Uint8Array(buffer.buffer, buffer.byteOffset + 20, jsonLength)
    ).trim());
  } catch {
    fail(`${label} has malformed GLB JSON metadata.`);
  }

  if (document?.asset?.version !== '2.0') fail(`${label} is not glTF 2.0.`);
  const externalBuffer = (document.buffers ?? []).some((item) =>
    typeof item.uri === 'string' && !item.uri.toLowerCase().startsWith('data:')
  );
  const externalImage = (document.images ?? []).some((item) =>
    typeof item.uri === 'string' && !item.uri.toLowerCase().startsWith('data:')
  );
  if (externalBuffer || externalImage) {
    fail(`${label} references external resources; presets must be self-contained.`);
  }
}

export async function validateCatalog(root = process.cwd()) {
  const manifestPath = path.join(root, 'static/models/catalog.json');
  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    fail(`cannot read static/models/catalog.json (${error.message}).`);
  }

  if (!isRecord(manifest) || manifest.schemaVersion !== 1 || !Array.isArray(manifest.models)) {
    fail('catalog must contain schemaVersion: 1 and a models array.');
  }

  const seen = new Set();
  for (const [index, model] of manifest.models.entries()) {
    const label = `models[${index}]`;
    if (!isRecord(model)) fail(`${label} must be an object.`);
    const required = ['id', 'name', 'description', 'category', 'format', 'assetPath', 'byteSize', 'sourceUrl', 'creator', 'license', 'attribution'];
    for (const field of required) {
      if (!(field in model)) fail(`${label} is missing ${field}.`);
    }
    if (typeof model.id !== 'string' || !SLUG_PATTERN.test(model.id)) {
      fail(`${label}.id must be a lowercase kebab-case slug.`);
    }
    if (seen.has(model.id)) fail(`duplicate model id "${model.id}".`);
    seen.add(model.id);

    for (const field of ['name', 'description', 'category', 'creator', 'license', 'attribution']) {
      if (typeof model[field] !== 'string' || !model[field].trim()) {
        fail(`${label}.${field} must be a non-empty string.`);
      }
    }
    if (model.format !== 'glb') fail(`${label}.format must be "glb"; other formats need an explicit reviewed importer decision.`);
    if (!Number.isSafeInteger(model.byteSize) || model.byteSize <= 0 || model.byteSize > MAX_PRESET_BYTES) {
      fail(`${label}.byteSize must be a positive integer no larger than 80 MiB.`);
    }
    try {
      const source = new URL(model.sourceUrl);
      if (source.protocol !== 'https:') fail(`${label}.sourceUrl must use HTTPS.`);
    } catch {
      fail(`${label}.sourceUrl must be a valid HTTPS URL.`);
    }

    const expectedAsset = `static/models/${model.id}/model.glb`;
    if (model.assetPath !== expectedAsset) fail(`${label}.assetPath must be "${expectedAsset}".`);
    const absoluteAsset = path.resolve(root, model.assetPath);
    if (!absoluteAsset.startsWith(path.resolve(root, 'static/models') + path.sep)) {
      fail(`${label}.assetPath escapes the preset model directory.`);
    }
    let asset;
    try {
      asset = await readFile(absoluteAsset);
    } catch {
      fail(`${label} asset is missing: ${model.assetPath}.`);
    }
    if (asset.byteLength !== model.byteSize) {
      fail(`${label}.byteSize does not match the actual asset size.`);
    }
    validateGlbHeader(asset, model.assetPath);

    if (model.previewPath !== undefined) {
      const expectedPreview = `static/models/${model.id}/preview.webp`;
      if (model.previewPath !== expectedPreview) {
        fail(`${label}.previewPath must be "${expectedPreview}".`);
      }
      try {
        const preview = await stat(path.resolve(root, model.previewPath));
        if (!preview.isFile()) fail(`${label} preview is not a file.`);
      } catch {
        fail(`${label} preview is missing: ${model.previewPath}.`);
      }
    }
  }

  return { count: manifest.models.length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const result = await validateCatalog();
    process.stdout.write(`Preset catalog valid (${result.count} model(s)).\\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\\n`);
    process.exitCode = 1;
  }
}
