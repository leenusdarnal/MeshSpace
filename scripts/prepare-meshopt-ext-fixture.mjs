import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { MeshoptEncoder } from 'meshoptimizer';

const outputPath = resolve(
  'node_modules/.cache/meshspace/MeshoptExtTriangle.gltf'
);

await MeshoptEncoder.ready;

// Original, deterministic triangle geometry created for this regression test.
// It is not copied from a third-party model. Encode with version 0: the
// bitstream required by the legacy EXT_meshopt_compression extension.
const positions = Buffer.alloc(3 * 3 * 4);
const positionValues = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0]
];
positionValues.forEach((vertex, vertexIndex) => {
  vertex.forEach((value, componentIndex) => {
    positions.writeFloatLE(value, (vertexIndex * 3 + componentIndex) * 4);
  });
});

const indices = Buffer.alloc(3 * 2);
[0, 1, 2].forEach((value, index) => indices.writeUInt16LE(value, index * 2));

const compressedPositions = Buffer.from(
  MeshoptEncoder.encodeGltfBuffer(
    new Uint8Array(positions),
    3,
    12,
    'ATTRIBUTES',
    0
  )
);
const compressedIndices = Buffer.from(
  MeshoptEncoder.encodeGltfBuffer(
    new Uint8Array(indices),
    3,
    2,
    'TRIANGLES',
    0
  )
);

const compressedIndexOffset = Math.ceil(compressedPositions.length / 4) * 4;
const compressed = Buffer.alloc(compressedIndexOffset + compressedIndices.length);
compressedPositions.copy(compressed, 0);
compressedIndices.copy(compressed, compressedIndexOffset);

const fallback = Buffer.concat([positions, indices]);
const asDataUri = (bytes) =>
  `data:application/octet-stream;base64,${bytes.toString('base64')}`;

const document = {
  asset: {
    version: '2.0',
    generator: 'MeshSpace legacy EXT Meshopt regression fixture'
  },
  extensionsUsed: ['EXT_meshopt_compression'],
  extensionsRequired: ['EXT_meshopt_compression'],
  buffers: [
    {
      uri: asDataUri(compressed),
      byteLength: compressed.length
    },
    {
      uri: asDataUri(fallback),
      byteLength: fallback.length,
      extensions: {
        EXT_meshopt_compression: { fallback: true }
      }
    }
  ],
  bufferViews: [
    {
      buffer: 1,
      byteOffset: 0,
      byteLength: positions.length,
      byteStride: 12,
      target: 34962,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: 0,
          byteLength: compressedPositions.length,
          byteStride: 12,
          count: 3,
          mode: 'ATTRIBUTES'
        }
      }
    },
    {
      buffer: 1,
      byteOffset: positions.length,
      byteLength: indices.length,
      target: 34963,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: compressedIndexOffset,
          byteLength: compressedIndices.length,
          byteStride: 2,
          count: 3,
          mode: 'TRIANGLES'
        }
      }
    }
  ],
  accessors: [
    {
      bufferView: 0,
      componentType: 5126,
      count: 3,
      type: 'VEC3',
      min: [0, 0, 0],
      max: [1, 1, 0]
    },
    {
      bufferView: 1,
      componentType: 5123,
      count: 3,
      type: 'SCALAR',
      min: [0],
      max: [2]
    }
  ],
  meshes: [
    {
      primitives: [
        {
          attributes: { POSITION: 0 },
          indices: 1
        }
      ]
    }
  ],
  nodes: [{ mesh: 0 }],
  scenes: [{ nodes: [0] }],
  scene: 0
};

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(document));
process.stdout.write(
  `Prepared generated EXT_meshopt_compression v0 triangle fixture at ${outputPath}\n`
);
