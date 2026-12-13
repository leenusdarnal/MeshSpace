export const MAX_MODEL_TEXTURE_DIMENSION = 8_192;
export const MAX_MODEL_TEXTURE_PIXELS = 16_777_216;
export const MAX_TOTAL_TEXTURE_PIXELS = 24_000_000;
export const MAX_ESTIMATED_TEXTURE_BYTES = 128 * 1024 * 1024;
export const MAX_MODEL_TEXTURE_COUNT = 128;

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

interface ParsedDataUri {
  metadata: string;
  payload: string;
  base64: boolean;
}

export const MAX_IMAGE_HEADER_BYTES = 1024 * 1024;

function parseDataUri(uri: string): ParsedDataUri {
  const separator = uri.indexOf(',');
  if (!/^data:/i.test(uri) || separator < 5) {
    throw new Error('This model contains an invalid embedded data resource.');
  }
  const metadata = uri.slice(5, separator);
  return {
    metadata,
    payload: uri.slice(separator + 1),
    base64: /;base64$/i.test(metadata)
  };
}

function decodeBase64Range(payload: string, start: number, end: number): Uint8Array {
  const encoded = payload.replace(/\s/g, '');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    throw new Error('This model contains an invalid base64 resource.');
  }
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
  const decodedLength = Math.floor((encoded.length * 3) / 4) - padding;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || end > decodedLength) {
    throw new Error('This model contains a truncated embedded resource.');
  }
  if (start === end) return new Uint8Array();

  const firstBlock = Math.floor(start / 3) * 4;
  const finalBlock = Math.ceil(end / 3) * 4;
  let decoded: string;
  try {
    decoded = atob(encoded.slice(firstBlock, finalBlock));
  } catch {
    throw new Error('This model contains an invalid base64 resource.');
  }

  const prefixBytes = start - Math.floor(start / 3) * 3;
  const output = new Uint8Array(decoded.length - prefixBytes);
  for (let index = prefixBytes; index < decoded.length; index += 1) {
    output[index - prefixBytes] = decoded.charCodeAt(index);
  }
  return output.slice(0, end - start);
}

/** Decode only the requested byte range of an embedded data URI. */
export function decodeDataUriRange(uri: string, start: number, end: number): Uint8Array {
  const { payload, base64 } = parseDataUri(uri);
  if (base64) return decodeBase64Range(payload, start, end);

  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start) {
    throw new Error('This model contains an invalid embedded resource range.');
  }
  const output = new Uint8Array(end - start);
  let byteIndex = 0;
  let outputIndex = 0;

  for (let index = 0; index < payload.length && byteIndex < end;) {
    let value: number;
    if (payload[index] === '%') {
      const hex = payload.slice(index + 1, index + 3);
      if (!/^[0-9a-f]{2}$/i.test(hex)) {
        throw new Error('This model contains an invalid embedded resource encoding.');
      }
      value = Number.parseInt(hex, 16);
      index += 3;
    } else {
      value = payload.charCodeAt(index);
      if (value > 0x7f) {
        throw new Error('This model contains an invalid embedded binary resource.');
      }
      index += 1;
    }

    if (byteIndex >= start) output[outputIndex++] = value;
    byteIndex += 1;
  }

  if (byteIndex < end) {
    throw new Error('This model contains a truncated embedded resource.');
  }
  return output;
}

/** Return the decoded length of a validated data URI without allocating its bytes. */
export function getDataUriByteLength(uri: string): number {
  const { payload, base64 } = parseDataUri(uri);
  if (base64) {
    const encoded = payload.replace(/\s/g, '');
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
      throw new Error('This model contains an invalid base64 resource.');
    }
    const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
    return Math.floor((encoded.length * 3) / 4) - padding;
  }

  let length = 0;
  for (let index = 0; index < payload.length;) {
    if (payload[index] === '%') {
      const hex = payload.slice(index + 1, index + 3);
      if (!/^[0-9a-f]{2}$/i.test(hex)) {
        throw new Error('This model contains an invalid embedded resource encoding.');
      }
      index += 3;
    } else {
      if (payload.charCodeAt(index) > 0x7f) {
        throw new Error('This model contains an invalid embedded binary resource.');
      }
      index += 1;
    }
    length += 1;
  }
  return length;
}

/** Read a bounded prefix for image-header inspection without decoding a whole large texture. */
export function decodeDataUriPrefix(uri: string, maxBytes = MAX_IMAGE_HEADER_BYTES): Uint8Array {
  const { payload, base64 } = parseDataUri(uri);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
    throw new Error('The embedded image header limit is invalid.');
  }

  if (base64) {
    const encoded = payload.replace(/\s/g, '');
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
      throw new Error('This model contains an invalid base64 resource.');
    }
    const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
    const decodedLength = Math.floor((encoded.length * 3) / 4) - padding;
    return decodeBase64Range(encoded, 0, Math.min(maxBytes, decodedLength));
  }

  const output: number[] = [];
  for (let index = 0; index < payload.length && output.length < maxBytes;) {
    let value: number;
    if (payload[index] === '%') {
      const hex = payload.slice(index + 1, index + 3);
      if (!/^[0-9a-f]{2}$/i.test(hex)) {
        throw new Error('This model contains an invalid embedded resource encoding.');
      }
      value = Number.parseInt(hex, 16);
      index += 3;
    } else {
      value = payload.charCodeAt(index);
      if (value > 0x7f) {
        throw new Error('This model contains an invalid embedded binary resource.');
      }
      index += 1;
    }
    output.push(value);
  }
  return Uint8Array.from(output);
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
  resolveBuffer: (index: number, start: number, rangeEnd: number, requiredEnd: number) => Uint8Array | undefined = () => undefined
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
      payload = decodeDataUriPrefix(image.uri);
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
      const start = bufferView.byteOffset ?? 0;
      const byteLength = bufferView.byteLength ?? 0;
      const end = start + byteLength;
      const declaredLength = document.buffers?.[bufferIndex]?.byteLength;
      if (
        !Number.isSafeInteger(end) ||
        (declaredLength !== undefined &&
          (!isSafeNonNegativeInteger(declaredLength) || end > declaredLength))
      ) {
        throw new Error('This model contains an out-of-bounds embedded texture buffer view.');
      }
      const rangeEnd = start + Math.min(byteLength, MAX_IMAGE_HEADER_BYTES);
      const range = resolveBuffer(bufferIndex, start, rangeEnd, end);
      if (!range) {
        throw new Error('This model could not safely inspect an embedded texture buffer view.');
      }
      if (range.byteLength !== rangeEnd - start) {
        throw new Error('This model contains an out-of-bounds embedded texture buffer view.');
      }
      payload = range;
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
