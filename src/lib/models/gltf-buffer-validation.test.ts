import { describe, expect, it } from 'vitest';
import {
  validateGltfBufferRanges,
  validateGltfSparseIndexValues,
  validateGltfPrimitiveIndexValues,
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

function sparseIndexDocument(componentType: number, bytes: Uint8Array): GltfBufferRangeDocument {
  const componentBytes = componentType === 5121 ? 1 : componentType === 5123 ? 2 : 4;
  const count = bytes.byteLength / componentBytes;
  const valuesOffset = Math.ceil(bytes.byteLength / 4) * 4;
  return {
    buffers: [{ byteLength: valuesOffset + count * 12 }],
    bufferViews: [
      { buffer: 0, byteLength: bytes.byteLength },
      { buffer: 0, byteOffset: valuesOffset, byteLength: count * 12 }
    ],
    accessors: [{
      count: 4,
      componentType: 5126,
      type: 'VEC3',
      sparse: {
        count,
        indices: { bufferView: 0, componentType },
        values: { bufferView: 1 }
      }
    }]
  };
}

function encodeSparseIndices(values: number[], componentType: number): Uint8Array {
  const bytesPerIndex = componentType === 5121 ? 1 : componentType === 5123 ? 2 : 4;
  const bytes = new Uint8Array(values.length * bytesPerIndex);
  const view = new DataView(bytes.buffer);
  values.forEach((value, index) => {
    const offset = index * bytesPerIndex;
    if (componentType === 5121) view.setUint8(offset, value);
    else if (componentType === 5123) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
  });
  return bytes;
}

describe('glTF embedded buffer range validation', () => {
  it('validates legacy EXT_meshopt_compression source ranges and decoded layout', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 256 }, { byteLength: 96 }],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: {
          EXT_meshopt_compression: {
            buffer: 0,
            byteOffset: 128,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES',
            filter: 'EXPONENTIAL'
          }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).not.toThrow();
  });

  it('rejects KHR-only COLOR filter in legacy EXT_meshopt_compression', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 256 }, { byteLength: 96 }],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: {
          EXT_meshopt_compression: {
            buffer: 0,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES',
            filter: 'COLOR'
          }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects buffers that declare both KHR and EXT meshopt fallback extensions', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{
        byteLength: 256,
        extensions: {
          KHR_meshopt_compression: { fallback: true },
          EXT_meshopt_compression: { fallback: true }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects simultaneous KHR and EXT meshopt compression on one bufferView', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 256 }, { byteLength: 96 }],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: {
          KHR_meshopt_compression: {
            buffer: 0,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES'
          },
          EXT_meshopt_compression: {
            buffer: 0,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES'
          }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('validates KHR_meshopt_compression source ranges and decoded layout', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 256 }, { byteLength: 96 }],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: {
          KHR_meshopt_compression: {
            buffer: 0,
            byteOffset: 128,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES',
            filter: 'NONE'
          }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).not.toThrow();
  });

  it.each([
    ['compressed bytes exceed buffer', { buffer: 0, byteOffset: 250, byteLength: 16, byteStride: 4, count: 24, mode: 'ATTRIBUTES' }],
    ['decoded view length mismatch', { buffer: 0, byteOffset: 0, byteLength: 64, byteStride: 4, count: 23, mode: 'ATTRIBUTES' }],
    ['attribute stride is not four-byte aligned', { buffer: 0, byteOffset: 0, byteLength: 48, byteStride: 6, count: 8, mode: 'ATTRIBUTES' }],
    ['triangle count is incomplete', { buffer: 0, byteOffset: 0, byteLength: 24, byteStride: 2, count: 12, mode: 'TRIANGLES' }],
    ['index mode cannot use a filter', { buffer: 0, byteOffset: 0, byteLength: 48, byteStride: 2, count: 24, mode: 'INDICES', filter: 'OCTAHEDRAL' }],
    ['quaternion filter requires eight-byte elements', { buffer: 0, byteOffset: 0, byteLength: 48, byteStride: 4, count: 12, mode: 'ATTRIBUTES', filter: 'QUATERNION' }]
  ])('rejects invalid KHR_meshopt_compression metadata: %s', (_name, meshopt) => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 256 }, { byteLength: 96 }],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: { KHR_meshopt_compression: meshopt }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('accepts finite accessor min/max arrays with the correct component count', () => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      count: 3,
      componentType: 5126,
      type: 'VEC3',
      min: [-1, 0, 0],
      max: [1, 2, 3]
    }];

    expect(() => validateGltfBufferRanges(document)).not.toThrow();
  });

  it.each([
    ['wrong component count', { min: [0, 0], max: [1, 1] }],
    ['non-finite values', { min: [0, 0, 0], max: [1, Number.POSITIVE_INFINITY, 1] }],
    ['inverted component bounds', { min: [0, 2, 0], max: [1, 1, 1] }]
  ])('rejects accessor bounds with %s', (_description, bounds) => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      count: 3,
      componentType: 5126,
      type: 'VEC3',
      ...bounds
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/accessor min\/max/i);
  });

  it('rejects fractional bounds for integer component types', () => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      count: 3,
      componentType: 5123,
      type: 'SCALAR',
      min: [0],
      max: [1.5]
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/accessor min\/max/i);
  });

  it('rejects integer accessor bounds outside the component representation', () => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      count: 3,
      componentType: 5123,
      type: 'SCALAR',
      min: [0],
      max: [65536]
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/accessor min\/max/i);
  });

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

  it('accepts strictly increasing sparse indices for all supported unsigned widths', () => {
    for (const componentType of [5121, 5123, 5125]) {
      const bytes = encodeSparseIndices([0, 2, 3], componentType);
      const document = sparseIndexDocument(componentType, bytes);
      validateGltfBufferRanges(document);

      expect(() =>
        validateGltfSparseIndexValues(document, (_bufferIndex, start, end) =>
          bytes.slice(start, end)
        )
      ).not.toThrow();
    }
  });

  it.each([
    ['duplicate', [0, 2, 2]],
    ['descending', [2, 1, 3]],
    ['equal to accessor count', [0, 4, 2]]
  ])('rejects sparse index values that are %s', (_description, values) => {
    const bytes = encodeSparseIndices(values as number[], 5121);
    const document = sparseIndexDocument(5121, bytes);
    validateGltfBufferRanges(document);

    expect(() =>
      validateGltfSparseIndexValues(document, (_bufferIndex, start, end) =>
        bytes.slice(start, end)
      )
    ).toThrow(/sparse accessor indices.*out of range or not strictly increasing/i);
  });

  it('rejects sparse index data that cannot be read completely from its embedded buffer', () => {
    const bytes = encodeSparseIndices([0, 1, 2], 5121);
    const document = sparseIndexDocument(5121, bytes);
    validateGltfBufferRanges(document);

    expect(() =>
      validateGltfSparseIndexValues(document, () => new Uint8Array(1))
    ).toThrow(/unavailable or truncated sparse accessor index data/i);
  });

  it.each([
    ['normalized index data', { type: 'SCALAR', componentType: 5123, normalized: true }],
    ['non-scalar index data', { type: 'VEC3', componentType: 5123 }],
    ['signed index data', { type: 'SCALAR', componentType: 5122 }]
  ])('rejects primitive indices with %s', (_description, indexAccessor) => {
    const document = validDocument();
    document.accessors = [
      { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
      { bufferView: 0, count: 3, ...indexAccessor }
    ];
    document.meshes = [{
      primitives: [{ attributes: { POSITION: 0 }, indices: 1 }]
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects primitive modes outside the glTF enum', () => {
    const document = validDocument();
    document.meshes = [{ primitives: [{ attributes: { POSITION: 0 }, mode: 7 }] }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects triangle primitives with a draw count that is not divisible by three', () => {
    const document = validDocument();
    document.accessors = [{
      bufferView: 0,
      count: 4,
      componentType: 5126,
      type: 'VEC3'
    }];
    document.meshes = [{ primitives: [{ attributes: { POSITION: 0 }, mode: 4 }] }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects primitives whose vertex attribute accessors have different counts', () => {
    const document = validDocument();
    document.accessors = [
      { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
      { bufferView: 0, count: 2, componentType: 5126, type: 'VEC3' }
    ];
    document.meshes = [{
      primitives: [{ attributes: { POSITION: 0, NORMAL: 1 } }]
    }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects primitive attributes that reference missing accessors', () => {
    const document = validDocument();
    document.meshes = [{ primitives: [{ attributes: { POSITION: 4 } }] }];

    expect(() => validateGltfBufferRanges(document)).toThrow(/out-of-bounds/i);
  });
});


describe('glTF primitive index value validation', () => {
  it('accepts index values below the POSITION vertex count', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 48 }],
      bufferViews: [
        { buffer: 0, byteLength: 36 },
        { buffer: 0, byteOffset: 36, byteLength: 3 }
      ],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
        { bufferView: 1, count: 3, componentType: 5121, type: 'SCALAR' }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
    };
    const data = new Uint8Array(48);
    data.set([0, 1, 2], 36);
    expect(() => validateGltfPrimitiveIndexValues(document, (_buffer, start, end) => data.subarray(start, end))).not.toThrow();
  });

  it('rejects an index value equal to the vertex count', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 48 }],
      bufferViews: [
        { buffer: 0, byteLength: 36 },
        { buffer: 0, byteOffset: 36, byteLength: 3 }
      ],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
        { bufferView: 1, count: 3, componentType: 5121, type: 'SCALAR' }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
    };
    const data = new Uint8Array(48);
    data.set([0, 1, 3], 36);
    expect(() => validateGltfPrimitiveIndexValues(document, (_buffer, start, end) => data.subarray(start, end)))
      .toThrow(/primitive indices.*outside the POSITION accessor/i);
  });

  it('applies sparse index accessor replacements before validating vertex references', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 44 }],
      bufferViews: [
        { buffer: 0, byteLength: 36 },
        { buffer: 0, byteOffset: 36, byteLength: 3 },
        { buffer: 0, byteOffset: 39, byteLength: 1 },
        { buffer: 0, byteOffset: 40, byteLength: 1 }
      ],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5126, type: 'VEC3' },
        {
          bufferView: 1,
          count: 3,
          componentType: 5121,
          type: 'SCALAR',
          sparse: {
            count: 1,
            indices: { bufferView: 2, componentType: 5121 },
            values: { bufferView: 3 }
          }
        }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
    };
    const data = new Uint8Array(44);
    data.set([0, 1, 2], 36);
    data[39] = 1;
    data[40] = 3;
    expect(() => validateGltfPrimitiveIndexValues(document, (_buffer, start, end) => data.subarray(start, end)))
      .toThrow(/primitive indices.*outside the POSITION accessor/i);
  });

  it('supports sparse primitive index accessors without a base bufferView', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [{ byteLength: 2 }],
      bufferViews: [
        { buffer: 0, byteLength: 1 },
        { buffer: 0, byteOffset: 1, byteLength: 1 }
      ],
      accessors: [
        { count: 3, componentType: 5126, type: 'VEC3' },
        {
          count: 3,
          componentType: 5121,
          type: 'SCALAR',
          sparse: {
            count: 1,
            indices: { bufferView: 0, componentType: 5121 },
            values: { bufferView: 1 }
          }
        }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }]
    };
    const data = new Uint8Array([1, 2]);

    expect(() =>
      validateGltfPrimitiveIndexValues(document, (_buffer, start, end) =>
        data.subarray(start, end)
      )
    ).not.toThrow();
  });

});



describe('Meshopt fallback buffer ownership', () => {
  const makeFallbackDocument = (
    extensionName: 'KHR_meshopt_compression' | 'EXT_meshopt_compression'
  ): GltfBufferRangeDocument => ({
    buffers: [
      { byteLength: 64 },
      {
        byteLength: 96,
        extensions: { [extensionName]: { fallback: true } }
      }
    ],
    bufferViews: [{
      buffer: 1,
      byteLength: 96,
      byteStride: 4,
      extensions: {
        [extensionName]: {
          buffer: 0,
          byteLength: 64,
          byteStride: 4,
          count: 24,
          mode: 'ATTRIBUTES'
        }
      }
    }]
  });

  it.each(['KHR_meshopt_compression', 'EXT_meshopt_compression'] as const)(
    'accepts a fallback buffer referenced only by matching %s buffer views',
    (extensionName) => {
      expect(() => validateGltfBufferRanges(makeFallbackDocument(extensionName))).not.toThrow();
    }
  );

  it.each(['KHR_meshopt_compression', 'EXT_meshopt_compression'] as const)(
    'rejects a %s fallback buffer referenced by an uncompressed buffer view',
    (extensionName) => {
      const document: GltfBufferRangeDocument = {
        buffers: [{
          byteLength: 96,
          extensions: { [extensionName]: { fallback: true } }
        }],
        bufferViews: [{ buffer: 0, byteLength: 96 }]
      };

      expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
    }
  );

  it.each(['KHR_meshopt_compression', 'EXT_meshopt_compression'] as const)(
    'rejects a %s fallback buffer used as a compressed source',
    (extensionName) => {
      const document: GltfBufferRangeDocument = {
        buffers: [
          {
            byteLength: 64,
            extensions: { [extensionName]: { fallback: true } }
          },
          { byteLength: 96 }
        ],
        bufferViews: [{
          buffer: 1,
          byteLength: 96,
          byteStride: 4,
          extensions: {
            [extensionName]: {
              buffer: 0,
              byteLength: 64,
              byteStride: 4,
              count: 24,
              mode: 'ATTRIBUTES'
            }
          }
        }]
      };

      expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
    }
  );


  it('rejects non-boolean fallback markers from untrusted JSON', () => {
    const document = {
      buffers: [{
        byteLength: 96,
        extensions: {
          EXT_meshopt_compression: { fallback: 'true' }
        }
      }]
    } as unknown as GltfBufferRangeDocument;

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });

  it('rejects a fallback buffer referenced through the other Meshopt extension', () => {
    const document: GltfBufferRangeDocument = {
      buffers: [
        { byteLength: 64 },
        {
          byteLength: 96,
          extensions: { EXT_meshopt_compression: { fallback: true } }
        }
      ],
      bufferViews: [{
        buffer: 1,
        byteLength: 96,
        byteStride: 4,
        extensions: {
          KHR_meshopt_compression: {
            buffer: 0,
            byteLength: 64,
            byteStride: 4,
            count: 24,
            mode: 'ATTRIBUTES'
          }
        }
      }]
    };

    expect(() => validateGltfBufferRanges(document)).toThrow(/invalid or out-of-bounds/i);
  });
});
