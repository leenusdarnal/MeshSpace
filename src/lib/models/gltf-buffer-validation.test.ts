import { describe, expect, it } from 'vitest';
import {
  validateGltfBufferRanges,
  type GltfBufferRangeDocument
} from './gltf-buffer-validation';

function validDocument(): GltfBufferRangeDocument {
  return {
    buffers: [{ byteLength: 64 }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 64 }],
    accessors: [{ bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
  };
}

describe('glTF embedded buffer range validation', () => {
  it('accepts an accessor stored in a valid interleaved buffer view', () => {
    const document = validDocument();
    document.bufferViews = [{ buffer: 0, byteLength: 44, byteStride: 16 }];
    expect(() => validateGltfBufferRanges(document)).not.toThrow();
  });

  it('accepts sparse accessors with tightly packed index and value views', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 64 }],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: 48, byteStride: 16 },
        { buffer: 0, byteOffset: 48, byteLength: 2 },
        { buffer: 0, byteOffset: 52, byteLength: 12 }
      ],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
        {
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: {
            count: 1,
            indices: { bufferView: 1, componentType: 5121 },
            values: { bufferView: 2 }
          }
        }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }]
    };

    expect(() => validateGltfBufferRanges(document)).not.toThrow();
  });

  it('rejects a buffer view that extends beyond its embedded buffer', () => {
    const document = validDocument();
    document.bufferViews = [{ buffer: 0, byteOffset: 63, byteLength: 2 }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects an accessor whose final strided element exceeds its buffer view', () => {
    const document = validDocument();
    document.bufferViews = [{ buffer: 0, byteLength: 32, byteStride: 16 }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects individually misaligned view and accessor offsets even when their sum is aligned', () => {
    const document = validDocument();
    document.bufferViews = [{
      buffer: 0,
      byteOffset: 2,
      byteLength: 40
    }];
    document.accessors = [{
      bufferView: 0,
      byteOffset: 2,
      count: 3,
      componentType: 5126,
      type: 'VEC3'
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects a misaligned accessor byte offset', () => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      byteOffset: 2,
      count: 3,
      componentType: 5126,
      type: 'VEC3'
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects sparse index accessors using signed or floating-point components', () => {
    const document = validDocument();
    document.accessors = [{
      count: 3,
      componentType: 5126,
      type: 'VEC3',
      sparse: {
        count: 1,
        indices: { bufferView: 0, componentType: 5126 },
        values: { bufferView: 0 }
      }
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects sparse values that extend beyond their buffer view', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 64 }],
      bufferViews: [
        { buffer: 0, byteLength: 6 },
        { buffer: 0, byteOffset: 8, byteLength: 36 }
      ],
      accessors: [{
        bufferView: 1,
        count: 3,
        componentType: 5126,
        type: 'VEC3',
        sparse: {
          count: 1,
          indices: { bufferView: 0, componentType: 5123 },
          values: { bufferView: 1, byteOffset: 35 }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects matrix accessors whose padded columns exceed the buffer view', () => {
    const document = validDocument();
    document.bufferViews = [{ buffer: 0, byteLength: 11 }];
    document.accessors = [{
      bufferView: 0,
      count: 1,
      componentType: 5121,
      type: 'MAT3'
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects a byte stride that violates glTF alignment requirements', () => {
    const document = validDocument();
    document.bufferViews = [{ buffer: 0, byteLength: 64, byteStride: 14 }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects an index accessor that uses an interleaved buffer view', () => {
    const document = validDocument();
    document.bufferViews = [
      { buffer: 0, byteLength: 64 },
      { buffer: 0, byteOffset: 0, byteLength: 64, byteStride: 16 }
    ];
    document.accessors = [
      { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
      { bufferView: 1, count: 3, componentType: 5123, type: 'SCALAR' }
    ];
    document.meshes = [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });

  it('rejects primitive attributes that reference missing accessors', () => {
    const document = validDocument();
    document.meshes = [{ primitives: [{ attributes: { POSITION: 4 } }] }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });
});
