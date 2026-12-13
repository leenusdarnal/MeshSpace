import { describe, expect, it } from 'vitest';
import {
  MAX_ESTIMATED_TEXTURE_BYTES,
  MAX_IMAGE_HEADER_BYTES,
  MAX_MODEL_TEXTURE_DIMENSION,
  decodeDataUriPrefix,
  decodeDataUriRange,
  estimateGltfTextureBudget,
  getDataUriByteLength
} from './texture-budget';

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13, false);
  bytes.set([73, 72, 68, 82], 12);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  bytes[24] = 8;
  bytes[25] = 6;
  bytes.set([0, 0, 0], 26);
  return bytes;
}

function dataUri(bytes: Uint8Array, mime = 'image/png'): string {
  let binary = '';
  for (const value of bytes) binary += String.fromCharCode(value);
  return `data:${mime};base64,${btoa(binary)}`;
}

function jpegHeader(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x11, 0x00, 0x02, 0x11, 0x00, 0x03, 0x11, 0x00,
    0xff, 0xd9
  ]);
}

describe('glTF embedded texture resource budgets', () => {
  it('decodes only the requested byte range from a base64 data URI', () => {
    const bytes = pngHeader(10, 20);
    const uri = dataUri(bytes);
    expect(decodeDataUriRange(uri, 8, 24)).toEqual(bytes.slice(8, 24));
    expect(getDataUriByteLength(uri)).toBe(bytes.byteLength);
  });

  it('decodes percent-encoded binary data URI ranges', () => {
    const bytes = pngHeader(10, 20);
    const encoded = Array.from(bytes, (value) => `%${value.toString(16).padStart(2, '0')}`).join('');
    const uri = `data:image/png,${encoded}`;
    expect(decodeDataUriRange(uri, 8, 24)).toEqual(bytes.slice(8, 24));
    expect(getDataUriByteLength(uri)).toBe(bytes.byteLength);
  });

  it('limits direct texture inspection to a bounded image header prefix', () => {
    const bytes = new Uint8Array(MAX_IMAGE_HEADER_BYTES + 32);
    bytes.set(pngHeader(10, 20));
    const prefix = decodeDataUriPrefix(dataUri(bytes));
    expect(prefix.byteLength).toBe(MAX_IMAGE_HEADER_BYTES);
    expect(prefix.slice(0, 24)).toEqual(bytes.slice(0, 24));
  });

  it('accepts a small embedded PNG and estimates decoded memory', () => {
    const budget = estimateGltfTextureBudget({
      images: [{ uri: dataUri(pngHeader(64, 32)) }]
    });
    expect(budget.textureCount).toBe(1);
    expect(budget.totalPixels).toBe(2048);
    expect(budget.estimatedBytes).toBeGreaterThan(0);
  });

  it('accepts embedded JPEG using its frame dimensions', () => {
    const budget = estimateGltfTextureBudget({
      images: [{ uri: dataUri(jpegHeader(320, 200), 'image/jpeg') }]
    });
    expect(budget.totalPixels).toBe(64_000);
  });

  it('rejects dimensions above the maximum dimension', () => {
    expect(() =>
      estimateGltfTextureBudget({
        images: [{ uri: dataUri(pngHeader(MAX_MODEL_TEXTURE_DIMENSION + 1, 1)) }]
      })
    ).toThrow(/dimension limit/i);
  });

  it('rejects malformed and truncated PNG headers', () => {
    expect(() =>
      estimateGltfTextureBudget({ images: [{ uri: dataUri(new Uint8Array([1, 2, 3])) }] })
    ).toThrow(/invalid or truncated header/i);
  });

  it('rejects MIME types that do not match the supported image formats', () => {
    expect(() =>
      estimateGltfTextureBudget({
        images: [{ uri: dataUri(pngHeader(2, 2), 'image/jpeg') }]
      })
    ).toThrow(/invalid or truncated header/i);
  });

  it('rejects an out-of-bounds GLB image buffer view', () => {
    const bytes = pngHeader(2, 2);
    expect(() =>
      estimateGltfTextureBudget(
        {
          buffers: [{ byteLength: bytes.byteLength }],
          bufferViews: [{ buffer: 0, byteOffset: 10, byteLength: 30 }],
          images: [{ bufferView: 0, mimeType: 'image/png' }]
        },
        () => bytes
      )
    ).toThrow(/out-of-bounds/i);
  });

  it('rejects embedded textures without a buffer payload', () => {
    expect(() =>
      estimateGltfTextureBudget({
        buffers: [{ byteLength: 33 }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 33 }],
        images: [{ bufferView: 0, mimeType: 'image/png' }]
      })
    ).toThrow(/could not safely inspect/i);
  });

  it('rejects unsupported texture formats', () => {
    expect(() =>
      estimateGltfTextureBudget({ images: [{ uri: dataUri(pngHeader(1, 1), 'image/webp') }] })
    ).toThrow(/PNG and JPEG/i);
  });

  it('accepts a PNG stored in a GLB buffer view', () => {
    const image = pngHeader(128, 128);
    const budget = estimateGltfTextureBudget(
      {
        buffers: [{ byteLength: image.byteLength }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: image.byteLength }],
        images: [{ bufferView: 0, mimeType: 'image/png' }]
      },
      () => image
    );
    expect(budget.totalPixels).toBe(16_384);
  });

  it('rejects an aggregate texture pixel budget exceeded by individually valid images', () => {
    expect(() =>
      estimateGltfTextureBudget({
        images: [
          { uri: dataUri(pngHeader(4096, 3072)) },
          { uri: dataUri(pngHeader(4096, 3072)) }
        ]
      })
    ).toThrow(/total decoded texture memory budget/i);
  });

  it('rejects a JPEG without a supported frame header', () => {
    expect(() =>
      estimateGltfTextureBudget({
        images: [{ uri: dataUri(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 'image/jpeg') }]
      })
    ).toThrow(/does not contain a supported frame header/i);
  });

  it('keeps the configured memory ceiling within the documented budget', () => {
    expect(MAX_ESTIMATED_TEXTURE_BYTES).toBe(128 * 1024 * 1024);
  });
});
