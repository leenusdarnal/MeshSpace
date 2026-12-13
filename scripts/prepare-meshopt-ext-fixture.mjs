import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { MeshoptEncoder } from 'meshoptimizer';

const outputPath = resolve(
  'node_modules/.cache/meshspace/MeshoptExtCube.gltf'
);

await MeshoptEncoder.ready;

// Original deterministic cube geometry created specifically for this
// regression fixture; it is not copied from a third-party model. Each face
// has independent normals and UVs. Encode with version 0, as required by the
// legacy EXT_meshopt_compression extension.
const faces = [
  {
    normal: [0, 0, 1],
    corners: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
  },
  {
    normal: [0, 0, -1],
    corners: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]
  },
  {
    normal: [1, 0, 0],
    corners: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]
  },
  {
    normal: [-1, 0, 0],
    corners: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]
  },
  {
    normal: [0, 1, 0],
    corners: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]
  },
  {
    normal: [0, -1, 0],
    corners: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]
  }
];

const vertexCount = faces.length * 4;
const vertexStride = 32; // POSITION (12) + NORMAL (12) + TEXCOORD_0 (8)
const vertexData = Buffer.alloc(vertexCount * vertexStride);
const indices = Buffer.alloc(faces.length * 6 * 2);
const textureCoordinates = [[0, 0], [1, 0], [1, 1], [0, 1]];
const faceIndices = [0, 1, 2, 0, 2, 3];

faces.forEach((face, faceIndex) => {
  const firstVertex = faceIndex * 4;

  face.corners.forEach((corner, cornerIndex) => {
    const offset = (firstVertex + cornerIndex) * vertexStride;
    corner.forEach((value, component) => {
      vertexData.writeFloatLE(value, offset + component * 4);
    });
    face.normal.forEach((value, component) => {
      vertexData.writeFloatLE(value, offset + 12 + component * 4);
    });
    textureCoordinates[cornerIndex].forEach((value, component) => {
      vertexData.writeFloatLE(value, offset + 24 + component * 4);
    });
  });

  faceIndices.forEach((localIndex, indexOffset) => {
    indices.writeUInt16LE(
      firstVertex + localIndex,
      (faceIndex * faceIndices.length + indexOffset) * 2
    );
  });
});

const compressedVertices = Buffer.from(
  MeshoptEncoder.encodeGltfBuffer(
    new Uint8Array(vertexData),
    vertexCount,
    vertexStride,
    'ATTRIBUTES',
    0
  )
);
const compressedIndices = Buffer.from(
  MeshoptEncoder.encodeGltfBuffer(
    new Uint8Array(indices),
    indices.length / 2,
    2,
    'TRIANGLES',
    0
  )
);

const compressedIndexOffset = Math.ceil(compressedVertices.length / 4) * 4;
const compressed = Buffer.alloc(compressedIndexOffset + compressedIndices.length);
compressedVertices.copy(compressed, 0);
compressedIndices.copy(compressed, compressedIndexOffset);

const fallback = Buffer.concat([vertexData, indices]);
const asDataUri = (bytes) =>
  `data:application/octet-stream;base64,${bytes.toString('base64')}`;

const document = {
  asset: {
    version: '2.0',
    generator: 'MeshSpace generated legacy EXT Meshopt cube regression fixture'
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
      byteLength: vertexData.length,
      byteStride: vertexStride,
      target: 34962,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: 0,
          byteLength: compressedVertices.length,
          byteStride: vertexStride,
          count: vertexCount,
          mode: 'ATTRIBUTES'
        }
      }
    },
    {
      buffer: 1,
      byteOffset: vertexData.length,
      byteLength: indices.length,
      target: 34963,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: compressedIndexOffset,
          byteLength: compressedIndices.length,
          byteStride: 2,
          count: indices.length / 2,
          mode: 'TRIANGLES'
        }
      }
    }
  ],
  accessors: [
    {
      bufferView: 0,
      byteOffset: 0,
      componentType: 5126,
      count: vertexCount,
      type: 'VEC3',
      min: [-1, -1, -1],
      max: [1, 1, 1]
    },
    {
      bufferView: 0,
      byteOffset: 12,
      componentType: 5126,
      count: vertexCount,
      type: 'VEC3'
    },
    {
      bufferView: 0,
      byteOffset: 24,
      componentType: 5126,
      count: vertexCount,
      type: 'VEC2',
      min: [0, 0],
      max: [1, 1]
    },
    {
      bufferView: 1,
      componentType: 5123,
      count: indices.length / 2,
      type: 'SCALAR',
      min: [0],
      max: [vertexCount - 1]
    }
  ],
  materials: [
    {
      name: 'Fixture neutral material',
      pbrMetallicRoughness: {
        baseColorFactor: [0.72, 0.76, 0.86, 1],
        metallicFactor: 0.08,
        roughnessFactor: 0.68
      }
    }
  ],
  meshes: [
    {
      primitives: [
        {
          attributes: {
            POSITION: 0,
            NORMAL: 1,
            TEXCOORD_0: 2
          },
          indices: 3,
          material: 0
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
  `Prepared generated EXT_meshopt_compression v0 cube fixture: ${vertexCount} vertices, ${indices.length / 6} triangles at ${outputPath}\n`
);
