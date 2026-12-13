import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it, vi } from 'vitest';
import { inspectModel } from './inspect';
import { loadModelFile } from './import';
import { MAX_MODEL_FILE_SIZE } from './library';

function padToFour(bytes: Uint8Array, padding: number): Uint8Array {
  const paddedLength = Math.ceil(bytes.length / 4) * 4;
  const result = new Uint8Array(paddedLength);
  result.fill(padding);
  result.set(bytes);
  return result;
}

function createTriangleGlb(
  overrides: {
    buffers?: Array<{ byteLength: number; uri?: string }>;
    bufferViews?: Array<{
      buffer?: number;
      byteOffset?: number;
      byteLength: number;
      byteStride?: number;
    }>;
    images?: Array<{ uri?: string }>;
    extensionsRequired?: string[];
    sparseIndexValues?: number[];
    accessors?: Array<{
      bufferView?: number;
      byteOffset?: number;
      count: number;
      componentType: number;
      type: string;
      min?: unknown[];
      max?: unknown[];
      sparse?: {
        count?: number;
        indices?: { bufferView?: number; byteOffset?: number; componentType?: number };
        values?: { bufferView?: number; byteOffset?: number };
      };
    }>;
  } = {}
): File {
  const { sparseIndexValues, ...documentOverrides } = overrides;
  const binary = new ArrayBuffer(44);
  const view = new DataView(binary);
  (sparseIndexValues ?? [0, 1, 2]).forEach((index, offset) =>
    view.setUint16(offset * 2, index, true)
  );
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  positions.forEach((value, index) => view.setFloat32(8 + index * 4, value, true));

  const document = {
    asset: { version: '2.0', generator: 'MeshSpace import test' },
    buffers: [{ byteLength: binary.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 6, target: 34963 },
      { buffer: 0, byteOffset: 8, byteLength: 36, target: 34962 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5123, count: 3, type: 'SCALAR', min: [0], max: [2] },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0,
    ...documentOverrides
  };

  const json = padToFour(new TextEncoder().encode(JSON.stringify(document)), 0x20);
  const bin = padToFour(new Uint8Array(binary), 0);
  const totalLength = 12 + 8 + json.length + 8 + bin.length;
  const glb = new ArrayBuffer(totalLength);
  const output = new DataView(glb);
  const bytes = new Uint8Array(glb);

  output.setUint32(0, 0x46546c67, true);
  output.setUint32(4, 2, true);
  output.setUint32(8, totalLength, true);
  output.setUint32(12, json.length, true);
  bytes.set([0x4a, 0x53, 0x4f, 0x4e], 16);
  bytes.set(json, 20);

  const binHeader = 20 + json.length;
  output.setUint32(binHeader, bin.length, true);
  bytes.set([0x42, 0x49, 0x4e, 0x00], binHeader + 4);
  bytes.set(bin, binHeader + 8);

  return new File([glb], 'triangle.glb', { type: 'model/gltf-binary' });
}

function createTriangleGltf(): File {
  const binary = new Uint8Array(44);
  const view = new DataView(binary.buffer);
  [0, 1, 2].forEach((index, offset) => view.setUint16(offset * 2, index, true));
  [0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((value, index) =>
    view.setFloat32(8 + index * 4, value, true)
  );
  const uri = `data:application/octet-stream;base64,${Buffer.from(binary).toString('base64')}`;
  const document = {
    asset: { version: '2.0', generator: 'MeshSpace cancellation test' },
    buffers: [{ uri, byteLength: binary.byteLength }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 6, target: 34963 },
      { buffer: 0, byteOffset: 8, byteLength: 36, target: 34962 }
    ],
    accessors: [
      { bufferView: 0, componentType: 5123, count: 3, type: 'SCALAR', min: [0], max: [2] },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0
  };

  return new File([JSON.stringify(document)], 'triangle.gltf', {
    type: 'model/gltf+json'
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function createBinaryStl(): File {
  const buffer = new ArrayBuffer(134);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  new TextEncoder().encode('MeshSpace binary STL test').forEach((value, index) => {
    bytes[index] = value;
  });
  view.setUint32(80, 1, true);
  const values = [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0];
  values.forEach((value, index) => view.setFloat32(84 + index * 4, value, true));
  view.setUint16(132, 0, true);
  return new File([buffer], 'triangle.stl', { type: 'model/stl' });
}

describe('model file importer', () => {
  it('parses a valid GLB and returns renderable geometry', async () => {
    const object = await loadModelFile(createTriangleGlb());
    expect(inspectModel(object)).toMatchObject({
      width: 1000,
      height: 1000,
      depth: 0,
      meshCount: 1,
      vertexCount: 3,
      triangleCount: 1
    });
  });

  it('rejects GLB primitive indices that reference a vertex outside POSITION', async () => {
    const file = createTriangleGlb({ sparseIndexValues: [0, 1, 3] });
    await expect(loadModelFile(file)).rejects.toThrow(/primitive indices.*outside the POSITION accessor/i);
  });
 
  it('rejects self-contained GLTF primitive indices outside POSITION', async () => {
    const binary = new Uint8Array(44);
    const view = new DataView(binary.buffer);
    [0, 1, 3].forEach((index, offset) => view.setUint16(offset * 2, index, true));
    [0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((value, index) =>
      view.setFloat32(8 + index * 4, value, true)
    );
    const uri = `data:application/octet-stream;base64,${Buffer.from(binary).toString('base64')}`;
    const document = {
      asset: { version: '2.0' },
      buffers: [{ uri, byteLength: binary.byteLength }],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: 6 },
        { buffer: 0, byteOffset: 8, byteLength: 36 }
      ],
      accessors: [
        { bufferView: 0, componentType: 5123, count: 3, type: 'SCALAR' },
        { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' }
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }]
    };
    const file = new File([JSON.stringify(document)], 'triangle.gltf', {
      type: 'model/gltf+json'
    });

    await expect(loadModelFile(file)).rejects.toThrow(
      /primitive indices.*outside the POSITION accessor/i
    );
  });

  it('rejects required Draco geometry with an actionable message before parsing', async () => {
    const file = createTriangleGlb({
      extensionsRequired: ['KHR_draco_mesh_compression']
    });

    await expect(loadModelFile(file)).rejects.toThrow(
      /requires Draco-compressed geometry.*Draco decoder is not included/i
    );
  });

  it('rejects required Basis Universal textures with an actionable message', async () => {
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        extensionsRequired: ['KHR_texture_basisu'],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'basis-texture.gltf',
      { type: 'model/gltf+json' }
    );

    await expect(loadModelFile(file)).rejects.toThrow(
      /requires Basis Universal.*texture transcoder is not configured/i
    );
  });

  it('rejects GLB files that reference external buffers before parsing', async () => {
    const file = createTriangleGlb({
      buffers: [{ byteLength: 44, uri: 'https://example.invalid/model.bin' }]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/external buffers or textures/);
  });

  it('rejects GLB files that reference external textures before parsing', async () => {
    const file = createTriangleGlb({ images: [{ uri: 'https://example.invalid/texture.png' }] });
    await expect(loadModelFile(file)).rejects.toThrow(/external buffers or textures/);
  });

  it('rejects GLB geometry above the decoded vertex budget before parsing', async () => {
    const file = createTriangleGlb({
      accessors: [
        { count: 3, componentType: 5123, type: 'SCALAR' },
        { count: 1_000_001, componentType: 5126, type: 'VEC3' }
      ]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/safe import limits.*vertices/i);
  });

  it('rejects inverted accessor min/max bounds before GLTFLoader parsing', async () => {
    const file = createTriangleGlb({
      accessors: [
        {
          bufferView: 0,
          componentType: 5123,
          count: 3,
          type: 'SCALAR',
          min: [2],
          max: [1]
        },
        { bufferView: 1, componentType: 5126, count: 3, type: 'VEC3' }
      ]
    });

    await expect(loadModelFile(file)).rejects.toThrow(/inverted glTF accessor min\/max bounds/i);
  });

  it('rejects a GLB buffer whose declared length exceeds its binary chunk', async () => {
    const file = createTriangleGlb({ buffers: [{ byteLength: 45 }] });
    await expect(loadModelFile(file)).rejects.toThrow(/truncated or invalid embedded buffer/i);
  });

  it('rejects GLB buffers that exceed the permitted three-byte padding', async () => {
    const file = createTriangleGlb({ buffers: [{ byteLength: 40 }] });
    await expect(loadModelFile(file)).rejects.toThrow(/truncated or invalid embedded buffer/i);
  });

  it('rejects a GLB buffer view that extends beyond the embedded buffer', async () => {
    const file = createTriangleGlb({
      bufferViews: [{ buffer: 0, byteOffset: 43, byteLength: 2 }]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/out-of-bounds embedded buffer range/i);
  });

  it('rejects a GLB accessor whose strided data extends beyond its buffer view', async () => {
    const file = createTriangleGlb({
      accessors: [
        { bufferView: 0, count: 3, componentType: 5123, type: 'SCALAR' },
        { bufferView: 1, byteOffset: 8, count: 3, componentType: 5126, type: 'VEC3' }
      ]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/out-of-bounds embedded buffer range/i);
  });

  it('rejects sparse GLB accessor indices that are not strictly increasing', async () => {
    const file = createTriangleGlb({
      sparseIndexValues: [1, 1, 2],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5123, type: 'SCALAR' },
        { bufferView: 1, count: 3, componentType: 5126, type: 'VEC3' },
        {
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: {
            count: 2,
            indices: { bufferView: 0, componentType: 5123 },
            values: { bufferView: 1 }
          }
        }
      ]
    });

    await expect(loadModelFile(file)).rejects.toThrow(/sparse accessor indices.*strictly increasing/i);
  });

  it('rejects sparse GLB accessor indices outside the accessor count', async () => {
    const file = createTriangleGlb({
      sparseIndexValues: [0, 3, 2],
      accessors: [
        { bufferView: 0, count: 3, componentType: 5123, type: 'SCALAR' },
        { bufferView: 1, count: 3, componentType: 5126, type: 'VEC3' },
        {
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: {
            count: 2,
            indices: { bufferView: 0, componentType: 5123 },
            values: { bufferView: 1 }
          }
        }
      ]
    });

    await expect(loadModelFile(file)).rejects.toThrow(/sparse accessor indices.*out of range/i);
  });

  it('rejects sparse GLB accessor values that extend beyond their buffer view', async () => {
    const file = createTriangleGlb({
      accessors: [
        { bufferView: 0, count: 3, componentType: 5123, type: 'SCALAR' },
        {
          bufferView: 1,
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: {
            count: 1,
            indices: { bufferView: 0, componentType: 5123 },
            values: { bufferView: 1, byteOffset: 35 }
          }
        }
      ]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/out-of-bounds embedded buffer range/i);
  });

  it('rejects out-of-range sparse indices in a self-contained GLTF data buffer', async () => {
    const bytes = new Uint8Array(28);
    bytes.set([0, 3]);
    const payload = btoa(String.fromCharCode(...bytes));
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        buffers: [{
          uri: `data:application/octet-stream;base64,${payload}`,
          byteLength: bytes.byteLength
        }],
        bufferViews: [
          { buffer: 0, byteOffset: 0, byteLength: 2 },
          { buffer: 0, byteOffset: 4, byteLength: 24 }
        ],
        accessors: [{
          count: 3,
          componentType: 5126,
          type: 'VEC3',
          sparse: {
            count: 2,
            indices: { bufferView: 0, componentType: 5121 },
            values: { bufferView: 1 }
          }
        }],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'invalid-sparse-indices.gltf',
      { type: 'model/gltf+json' }
    );

    await expect(loadModelFile(file)).rejects.toThrow(/sparse accessor indices.*out of range/i);
  });

  it('rejects an embedded GLTF data buffer shorter than its declared byteLength', async () => {
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        buffers: [{ uri: 'data:application/octet-stream;base64,AQID', byteLength: 4 }],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'truncated-buffer.gltf',
      { type: 'model/gltf+json' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/truncated or invalid embedded buffer/i);
  });

  it('rejects malformed embedded GLB texture data before invoking GLTFLoader', async () => {
    const file = createTriangleGlb({
      images: [{ uri: 'data:image/png;base64,AQID' }]
    });
    await expect(loadModelFile(file)).rejects.toThrow(/invalid or truncated header/i);
  });

  it('rejects malformed embedded GLTF texture data during preflight', async () => {
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        images: [{ uri: 'data:image/png;base64,AQID' }],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'broken-texture.gltf',
      { type: 'model/gltf+json' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/invalid or truncated header/i);
  });

  it('honours an already-aborted import signal before reading the file', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      loadModelFile(new File(['v 0 0 0'], 'cancelled.obj'), { signal: controller.signal })
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it.each([
    ['GLB', createTriangleGlb],
    ['GLTF', createTriangleGltf]
  ])(
    'stops awaiting a pending %s parse on cancellation and disposes its late scene',
    async (_format, createFile) => {
      const parse = deferred<{ scene: THREE.Object3D }>();
      const parseAsync = vi
        .spyOn(GLTFLoader.prototype, 'parseAsync')
        .mockReturnValue(parse.promise as never);
      const controller = new AbortController();
      const scene = new THREE.Group();
      const geometry = new THREE.BufferGeometry();
      const material = new THREE.MeshStandardMaterial();
      scene.add(new THREE.Mesh(geometry, material));
      const disposeGeometry = vi.spyOn(geometry, 'dispose');
      const disposeMaterial = vi.spyOn(material, 'dispose');

      try {
        const pending = loadModelFile(createFile(), { signal: controller.signal });
        await vi.waitFor(() => expect(parseAsync).toHaveBeenCalledTimes(1));

        controller.abort();
        await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
        expect(disposeGeometry).not.toHaveBeenCalled();
        expect(disposeMaterial).not.toHaveBeenCalled();

        // GLTFLoader.parseAsync is not interruptible. Its eventual result must
        // be disposed rather than returned to a cancelled import.
        parse.resolve({ scene });
        await vi.waitFor(() => {
          expect(disposeGeometry).toHaveBeenCalledTimes(1);
          expect(disposeMaterial).toHaveBeenCalledTimes(1);
        });
      } finally {
        parseAsync.mockRestore();
      }
    }
  );

  it('terminates an active OBJ worker when the import is cancelled', async () => {
    const workers: Array<{
      onmessage: ((event: MessageEvent) => void) | null;
      onerror: ((event: ErrorEvent) => void) | null;
      onmessageerror: ((event: MessageEvent) => void) | null;
      terminated: boolean;
      postMessage: () => void;
      terminate: () => void;
    }> = [];

    class FakeWorker {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      onmessageerror: ((event: MessageEvent) => void) | null = null;
      terminated = false;

      constructor() {
        workers.push(this);
      }

      postMessage() {}
      terminate() {
        this.terminated = true;
      }
    }

    vi.stubGlobal('Worker', FakeWorker);
    try {
      const controller = new AbortController();
      const pending = loadModelFile(
        new File(['v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'], 'cancel.obj'),
        { signal: controller.signal }
      );
      await vi.waitFor(() => expect(workers).toHaveLength(1));
      controller.abort();
      await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
      expect(workers[0]?.terminated).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects non-finite OBJ geometry in the main-thread fallback', async () => {
    const file = new File(
      ['v 0 0 0\nf 1 2 3\n'],
      'invalid-coordinates.obj',
      { type: 'text/plain' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/non-finite geometry|renderable mesh/i);
  });

  it('releases a failed worker and surfaces its parser error', async () => {
    const workers: Array<{ terminated: boolean }> = [];

    class FailingWorker {
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      onmessageerror: ((event: MessageEvent) => void) | null = null;
      terminated = false;

      constructor() {
        workers.push(this);
      }

      postMessage() {
        queueMicrotask(() => {
          this.onmessage?.({
            data: { type: 'error', message: 'Worker parser fixture failure.' }
          } as MessageEvent);
        });
      }

      terminate() {
        this.terminated = true;
      }
    }

    vi.stubGlobal('Worker', FailingWorker);
    try {
      const file = new File(
        ['v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'],
        'worker-error.obj'
      );
      await expect(loadModelFile(file)).rejects.toThrow(/Worker parser fixture failure/);
      expect(workers[0]?.terminated).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('parses OBJ quad faces as renderable triangles', async () => {
    const file = new File(
      ['v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n'],
      'quad.obj',
      { type: 'text/plain' }
    );
    const object = await loadModelFile(file);
    expect(inspectModel(object).meshCount).toBe(1);
    expect(inspectModel(object).triangleCount).toBe(2);
  });

  it('parses a binary STL triangle', async () => {
    const object = await loadModelFile(createBinaryStl());
    expect(inspectModel(object)).toMatchObject({
      meshCount: 1,
      vertexCount: 3,
      triangleCount: 1
    });
  });

  it('rejects GLTF files that reference external resources', async () => {
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        buffers: [{ uri: 'model.bin', byteLength: 12 }],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'external.gltf',
      { type: 'model/gltf+json' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/external buffers or textures/);
  });

  it('rejects malformed GLTF JSON before invoking GLTFLoader', async () => {
    const file = new File(['{"asset":'], 'malformed.gltf', { type: 'model/gltf+json' });
    await expect(loadModelFile(file)).rejects.toThrow(/not valid JSON/i);
  });

  it('rejects GLTF documents that do not declare version 2.0', async () => {
    const file = new File(
      [JSON.stringify({ asset: { version: '1.0' }, scenes: [{ nodes: [] }], scene: 0 })],
      'legacy.gltf',
      { type: 'model/gltf+json' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/Only glTF 2.0 files are supported/i);
  });

  it('rejects external GLTF image resources before invoking GLTFLoader', async () => {
    const file = new File(
      [JSON.stringify({
        asset: { version: '2.0' },
        images: [{ uri: 'https://example.invalid/texture.png' }],
        scenes: [{ nodes: [] }],
        scene: 0
      })],
      'external-image.gltf',
      { type: 'model/gltf+json' }
    );
    await expect(loadModelFile(file)).rejects.toThrow(/external buffers or textures/i);
  });

  it('rejects malformed GLB headers before parsing', async () => {
    const file = new File([new Uint8Array(32)], 'broken.glb');
    await expect(loadModelFile(file)).rejects.toThrow(/valid glTF 2.0 binary/);
  });

  it('rejects STEP CAD files with an actionable conversion message', async () => {
    const file = new File(['ISO-10303-21;'], 'part.step');
    await expect(loadModelFile(file)).rejects.toThrow(/STEP CAD files are not supported/);
  });

  it('rejects unsupported, empty and oversized files before parsing', async () => {
    await expect(loadModelFile(new File(['x'], 'part.fbx'))).rejects.toThrow(/Unsupported model format/);
    await expect(loadModelFile(new File([], 'empty.obj'))).rejects.toThrow(/empty/);

    const oversized = new File(['x'], 'large.glb');
    Object.defineProperty(oversized, 'size', { value: MAX_MODEL_FILE_SIZE + 1 });
    await expect(loadModelFile(oversized)).rejects.toThrow(/80 MB import limit/);
  });

  it('accepts uppercase file extensions', async () => {
    const file = createTriangleGlb();
    const uppercase = new File([await file.arrayBuffer()], 'TRIANGLE.GLB');
    const object = await loadModelFile(uppercase);
    expect(object).toBeInstanceOf(THREE.Object3D);
  });

  it('rejects a truncated GLB chunk header before parsing', async () => {
    const valid = await createTriangleGlb().arrayBuffer();
    const malformed = new ArrayBuffer(valid.byteLength + 4);
    new Uint8Array(malformed).set(new Uint8Array(valid));
    new DataView(malformed).setUint32(8, malformed.byteLength, true);

    await expect(loadModelFile(new File([malformed], 'truncated-chunk.glb')))
      .rejects.toThrow(/truncated chunk header/i);
  });

  it('rejects a GLB chunk whose declared length extends beyond the file', async () => {
    const valid = await createTriangleGlb().arrayBuffer();
    const malformed = valid.slice(0);
    const chunkHeaderOffset = malformed.byteLength - 52;
    new DataView(malformed).setUint32(chunkHeaderOffset, 0xfffffffc, true);

    await expect(loadModelFile(new File([malformed], 'oversized-chunk.glb')))
      .rejects.toThrow(/invalid chunk length/i);
  });

  it('rejects duplicate GLB binary buffer chunks', async () => {
    const valid = await createTriangleGlb().arrayBuffer();
    const malformed = new ArrayBuffer(valid.byteLength + 8);
    new Uint8Array(malformed).set(new Uint8Array(valid));
    const view = new DataView(malformed);
    view.setUint32(8, malformed.byteLength, true);
    view.setUint32(valid.byteLength, 0, true);
    view.setUint32(valid.byteLength + 4, 0x004e4942, true);

    await expect(loadModelFile(new File([malformed], 'duplicate-bin.glb')))
      .rejects.toThrow(/more than one binary buffer chunk/i);
  });
});
