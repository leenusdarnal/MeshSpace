export const MAX_MODEL_TEXTURE_DIMENSION = 8_192;
export const MAX_MODEL_TEXTURE_PIXELS = 16_777_216;
export const MAX_TOTAL_TEXTURE_PIXELS = 24_000_000;
export const MAX_ESTIMATED_TEXTURE_BYTES = 128 * 1024 * 1024;
export const MAX_MODEL_TEXTURE_COUNT = 128;
const MAX_EMBEDDED_RESOURCE_BYTES = 80 * 1024 * 1024;

export interface TextureBudget {
  textureCount: number;
  totalPixels: number;
  estimatedBytes: number;
}

export interface GltfTextureDocument {
  buffers?: Array<{ uri?: string; byteLength?: number }>;
  bufferViews?: Array<{ buffer?: number; byteOffset?: number; byteLength?: number }>;
  images?: Array<{ uri?: string; bufferView?: number; mimeType?: string }>;
}

interface ImageDimensions {
  width: number;
  height: number;
}

function isSafeNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && typeof value === 'number' && value >= 0;
}

/** Decode a data URI without allowing a remote fetch or allocating an unbounded payload. */
export function decodeDataUriBytes(uri: string): Uint8Array {
  const separator = uri.indexOf(',');
  if (!uri.startsWith('data:') || separator < 5) {
    throw new Error('This model contains an invalid embedded data resource.');
  }

  const metadata = uri.slice(5, separator);
  const payload = uri.slice(separator + 1);
  const isBase64 = /;base64$/i.test(metadata);

  if (isBase64) {
    const encoded = payload.replace(/\s/g, '');
    const estimatedLength = Math.floor((encoded.length * 3) / 4);
    if (estimatedLength > MAX_EMBEDDED_RESOURCE_BYTES) {
      throw new Error('This model contains an embedded resource that is too large to inspect safely.');
    }
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
      throw new Error('This model contains an invalid base64 resource.');
    }

    let decoded: string;
    try {
      decoded = atob(encoded);
    } catch {
      throw new Error('This model contains an invalid base64 resource.');
    }
    const bytes = new Uint8Array(decoded.length);
    for (let index = 0; index < decoded.length; index += 1) {
      bytes[index] = decoded.charCodeAt(index);
    }
    return bytes;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(payload);
  } catch {
    throw new Error('This model contains an invalid embedded resource encoding.');
  }
  if (decoded.length > MAX_EMBEDDED_RESOURCE_BYTES) {
    throw new Error('This model contains an embedded resource that is too large to inspect safely.');
  }

  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) {
    const value = decoded.charCodeAt(index);
    if (value > 0xff) {
      throw new Error('This model contains an invalid embedded binary resource.');
    }
    bytes[index] = value;
  }
  return bytes;
}

function pngDimensions(bytes: Uint8Array): ImageDimensions {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 24 || signature.some((value, index) => bytes[index] !== value)) {
    throw new Error('An embedded PNG texture has an invalid or truncated header.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(8, false) !== 13 ||
      bytes[12] !== 73 || bytes[13] !== 72 || bytes[14] !== 68 || bytes[15] !== 82) {
    throw new Error('An embedded PNG texture has an invalid IHDR header.');
  }
  return { width: view.getUint32(16, false), height: view.getUint32(20, false) };
}

const JPEG_START_OF_FRAME_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
]);

function jpegDimensions(bytes: Uint8Array): ImageDimensions {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('An embedded JPEG texture has an invalid or truncated header.');
  }

  let offset = 2;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      throw new Error('An embedded JPEG texture contains an invalid marker sequence.');
    }
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) break;

    const marker = bytes[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    if (offset + 2 > bytes.length) {
      throw new Error('An embedded JPEG texture has a truncated segment.');
    }
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) {
      throw new Error('An embedded JPEG texture has an invalid segment length.');
    }

    if (JPEG_START_OF_FRAME_MARKERS.has(marker)) {
      if (segmentLength < 8) {
        throw new Error('An embedded JPEG texture has an invalid frame header.');
      }
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return {
        height: view.getUint16(offset + 3, false),
        width: view.getUint16(offset + 5, false)
      };
    }

    offset += segmentLength;
  }

  throw new Error('An embedded JPEG texture does not contain a supported frame header.');
}

function inspectImage(bytes: Uint8Array, mimeType: string): ImageDimensions {
  const normalizedMime = mimeType.split(';', 1)[0]?.trim().toLowerCase();
  let dimensions: ImageDimensions;

  if (normalizedMime === 'image/png') {
    dimensions = pngDimensions(bytes);
  } else if (normalizedMime === 'image/jpeg') {
    dimensions = jpegDimensions(bytes);
  } else {
    throw new Error('MeshSpace accepts embedded PNG and JPEG textures only.');
  }

  if (
    !isSafeNonNegativeInteger(dimensions.width) ||
    !isSafeNonNegativeInteger(dimensions.height) ||
    dimensions.width === 0 ||
    dimensions.height === 0
  ) {
    throw new Error('An embedded texture declares invalid dimensions.');
  }

  return dimensions;
}

/**
 * Preflights image headers without decoding the image or creating GPU resources.
 * The estimate assumes RGBA8 storage plus approximately one-third mipmap overhead.
 */
export function estimateGltfTextureBudget(
  document: GltfTextureDocument,
  resolveBuffer: (index: number) => Uint8Array | undefined = () => undefined
): TextureBudget {
  const images = document.images ?? [];
  if (images.length > MAX_MODEL_TEXTURE_COUNT) {
    throw new Error(`This model contains more than ${MAX_MODEL_TEXTURE_COUNT} embedded textures.`);
  }

  let totalPixels = 0;
  let estimatedBytes = 0;

  for (const image of images) {
    let payload: Uint8Array;
    let mimeType = image.mimeType ?? '';

    if (typeof image.uri === 'string') {
      const comma = image.uri.indexOf(',');
      if (comma < 0) {
        throw new Error('This model contains an invalid embedded texture URI.');
      }
      const metadata = image.uri.slice(5, comma);
      mimeType = metadata.split(';', 1)[0] ?? '';
      payload = decodeDataUriBytes(image.uri);
    } else if (image.bufferView !== undefined) {
      if (!isSafeNonNegativeInteger(image.bufferView)) {
        throw new Error('This model contains an invalid texture buffer view.');
      }
      const bufferView = document.bufferViews?.[image.bufferView];
      if (!bufferView ||
          !isSafeNonNegativeInteger(bufferView.buffer ?? 0) ||
          !isSafeNonNegativeInteger(bufferView.byteOffset ?? 0) ||
          !isSafeNonNegativeInteger(bufferView.byteLength) ||
          (bufferView.byteLength ?? 0) === 0) {
        throw new Error('This model contains an invalid texture buffer view.');
      }

      const bufferIndex = bufferView.buffer ?? 0;
      const buffer = resolveBuffer(bufferIndex);
      if (!buffer) {
        throw new Error('MeshSpace could not safely inspect an embedded texture buffer.');
      }
      const start = bufferView.byteOffset ?? 0;
      const end = start + (bufferView.byteLength ?? 0);
      const declaredLength = document.buffers?.[bufferIndex]?.byteLength;
      if (
        !Number.isSafeInteger(end) ||
        end > buffer.byteLength ||
        (declaredLength !== undefined &&
          (!isSafeNonNegativeInteger(declaredLength) || end > declaredLength))
      ) {
        throw new Error('This model contains an out-of-bounds embedded texture buffer view.');
      }
      payload = buffer.subarray(start, end);
    } else {
      throw new Error('This model contains a texture without an embedded image resource.');
    }

    const dimensions = inspectImage(payload, mimeType);
    if (
      dimensions.width > MAX_MODEL_TEXTURE_DIMENSION ||
      dimensions.height > MAX_MODEL_TEXTURE_DIMENSION
    ) {
      throw new Error(
        `This model contains a texture larger than MeshSpace's ${MAX_MODEL_TEXTURE_DIMENSION.toLocaleString()} px dimension limit.`
      );
    }

    const pixels = dimensions.width * dimensions.height;
    if (!Number.isSafeInteger(pixels) || pixels > MAX_MODEL_TEXTURE_PIXELS) {
      throw new Error('This model contains a texture that exceeds the per-image pixel limit.');
    }

    totalPixels += pixels;
    estimatedBytes += Math.ceil((pixels * 16) / 3);

    if (
      !Number.isSafeInteger(totalPixels) ||
      totalPixels > MAX_TOTAL_TEXTURE_PIXELS ||
      !Number.isSafeInteger(estimatedBytes) ||
      estimatedBytes > MAX_ESTIMATED_TEXTURE_BYTES
    ) {
      throw new Error('This model exceeds MeshSpace\'s total decoded texture memory budget.');
    }
  }

  return { textureCount: images.length, totalPixels, estimatedBytes };
}
