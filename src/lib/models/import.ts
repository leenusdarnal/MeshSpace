import * as THREE from 'three';
import { awaitWithAbort } from './abortable';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { MAX_MODEL_FILE_SIZE } from './library';
import {
  estimateGltfGeometryBudget,
  estimateObjGeometryBudget,
  estimateStlGeometryBudget
} from './resource-budget';
import { decodeDataUriRange, estimateGltfTextureBudget, getDataUriByteLength } from './texture-budget';
import {
  validateGltfBufferRanges,
  validateGltfSparseIndexValues,
  validateGltfPrimitiveIndexValues
} from './gltf-buffer-validation';
import type {
  WorkerMeshData,
  WorkerModelFormat,
  WorkerModelResult
} from './model-import-worker-core';

const SUPPORTED_FORMATS = new Set(['glb', 'gltf', 'obj', 'stl']);
const GLTF_METERS_TO_MILLIMETERS = 1000;
const GLB_JSON_CHUNK_TYPE = 0x4e4f534a;

type GltfDocument = {
  asset?: { version?: string };
  extensionsRequired?: string[];
  buffers?: Array<{ uri?: string; byteLength?: number }>;
  bufferViews?: Array<{
    buffer?: number;
    byteOffset?: number;
    byteLength?: number;
    byteStride?: number;
  }>;
  images?: Array<{ uri?: string; bufferView?: number; mimeType?: string }>;
  accessors?: Array<{
    bufferView?: number;
    byteOffset?: number;
    count?: number;
    componentType?: number;
    type?: string;
    normalized?: boolean;
    min?: unknown[];
    max?: unknown[];
    sparse?: {
      count?: number;
      indices?: { bufferView?: number; byteOffset?: number; componentType?: number };
      values?: { bufferView?: number; byteOffset?: number };
    };
  }>;
  meshes?: Array<{
    primitives?: Array<{
      attributes?: Record<string, number>;
      indices?: number;
      mode?: number;
    }>;
  }>;
};

async function createGltfLoader(): Promise<GLTFLoader> {
  // Keep the decoder in its own lazy-loaded chunk; it is not needed for OBJ/STL.
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

type SupportedModelFormat = 'glb' | 'gltf' | 'obj' | 'stl';

function isSupportedFormat(extension: string): extension is SupportedModelFormat {
  return SUPPORTED_FORMATS.has(extension);
}

function extensionOf(name: string): string {
  return name.split('.').pop()?.trim().toLowerCase() ?? '';
}

function ensureSupportedRequiredExtensions(document: GltfDocument): void {
  const required = document.extensionsRequired ?? [];
  if (!Array.isArray(required) || required.some((extension) => typeof extension !== 'string')) {
    throw new Error('This model contains an invalid required glTF extension list.');
  }

  for (const extension of required) {
    if (extension === 'KHR_draco_mesh_compression') {
      throw new Error(
        'This model requires Draco-compressed geometry, but the Draco decoder is not included in MeshSpace. Re-export the model with Draco compression disabled or use an uncompressed/meshopt-compressed GLB.'
      );
    }
    if (extension === 'KHR_texture_basisu') {
      throw new Error(
        'This model requires Basis Universal (KTX2) textures, but the texture transcoder is not configured in MeshSpace. Re-export with PNG or JPEG textures.'
      );
    }
  }
}

function ensureSelfContainedGltfDocument(
  document: GltfDocument,
  requireBufferUri: boolean
): void {
  ensureSupportedRequiredExtensions(document);
  if (document.asset?.version !== '2.0') {
    throw new Error('Only glTF 2.0 files are supported.');
  }

  const externalBuffer = (document.buffers ?? []).some(
    (buffer) =>
      (requireBufferUri && typeof buffer.uri !== 'string') ||
      (buffer.uri !== undefined && !buffer.uri.toLowerCase().startsWith('data:'))
  );
  const externalImage = (document.images ?? []).some(
    (image) => image.uri !== undefined && !image.uri.toLowerCase().startsWith('data:')
  );

  if (externalBuffer || externalImage) {
    throw new Error(
      'This model references external buffers or textures. MeshSpace accepts self-contained GLB/GLTF files only. Export the model as a GLB to include its resources.'
    );
  }
}

function validateEmbeddedBufferLengths(
  document: GltfDocument,
  getBufferLength: (index: number, buffer: { uri?: string; byteLength?: number }) => number | undefined,
  allowGlbPadding = false
): void {
  const buffers = document.buffers ?? [];
  if (allowGlbPadding && buffers.length > 1) {
    throw new Error('This GLB file declares more than one buffer.');
  }

  buffers.forEach((buffer, index) => {
    const declaredLength = buffer.byteLength;
    if (!Number.isSafeInteger(declaredLength) || (declaredLength ?? 0) < 1) {
      throw new Error('This model contains an invalid embedded buffer length.');
    }
    const actualLength = getBufferLength(index, buffer);
    if (
      actualLength === undefined ||
      actualLength < (declaredLength ?? 0) ||
      (allowGlbPadding && actualLength - (declaredLength ?? 0) > 3)
    ) {
      throw new Error('This model contains a truncated or invalid embedded buffer.');
    }
  });
}

function readEmbeddedBufferRange(
  document: GltfDocument,
  index: number,
  start: number,
  end: number,
  binaryChunk?: Uint8Array
): Uint8Array | undefined {
  const buffer = document.buffers?.[index];
  const declaredLength = buffer?.byteLength;
  if (
    !buffer ||
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end < start ||
    !Number.isSafeInteger(declaredLength) ||
    end > (declaredLength ?? 0)
  ) {
    return undefined;
  }

  if (typeof buffer.uri === 'string' && buffer.uri.toLowerCase().startsWith('data:')) {
    if (end > getDataUriByteLength(buffer.uri)) return undefined;
    return decodeDataUriRange(buffer.uri, start, end);
  }

  if (buffer.uri === undefined && index === 0 && binaryChunk) {
    if (end > binaryChunk.byteLength) return undefined;
    return binaryChunk.subarray(start, end);
  }

  return undefined;
}

function estimateTextureBudget(document: GltfDocument, binaryChunk?: Uint8Array): void {
  estimateGltfTextureBudget(document, (index, start, rangeEnd, requiredEnd) => {
    const buffer = document.buffers?.[index];
    if (!buffer) return undefined;
    if (typeof buffer.uri === 'string' && buffer.uri.startsWith('data:')) {
      if (requiredEnd > getDataUriByteLength(buffer.uri)) return undefined;
      return decodeDataUriRange(buffer.uri, start, rangeEnd);
    }
    if (buffer.uri === undefined && index === 0 && binaryChunk) {
      if (requiredEnd > binaryChunk.byteLength) return undefined;
      return binaryChunk.subarray(start, rangeEnd);
    }
    return undefined;
  });
}

function parseGltfDocument(text: string): GltfDocument {
  try {
    return JSON.parse(text) as GltfDocument;
  } catch {
    throw new Error('This GLTF file is not valid JSON.');
  }
}

function ensureSelfContainedGltf(text: string): GltfDocument {
  const document = parseGltfDocument(text);
  ensureSelfContainedGltfDocument(document, true);
  validateEmbeddedBufferLengths(document, (_index, buffer) =>
    typeof buffer.uri === 'string' ? getDataUriByteLength(buffer.uri) : undefined
  );
  validateGltfBufferRanges(document);
  estimateGltfGeometryBudget(document);
  validateGltfSparseIndexValues(document, (index, start, end) =>
    readEmbeddedBufferRange(document, index, start, end)
  );
  validateGltfPrimitiveIndexValues(document, (index, start, end) =>
    readEmbeddedBufferRange(document, index, start, end)
  );
  estimateTextureBudget(document);
  return document;
}

/**
 * Validates the GLB container and its JSON resource references before handing
 * the bytes to Three.js. GLTFLoader can otherwise resolve URI resources.
 */
function ensureValidGlb(buffer: ArrayBuffer): GltfDocument {
  if (buffer.byteLength < 20) {
    throw new Error('This GLB file is incomplete.');
  }

  const view = new DataView(buffer);
  if (
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== buffer.byteLength
  ) {
    throw new Error('This is not a valid glTF 2.0 binary (GLB) file.');
  }

  const jsonLength = view.getUint32(12, true);
  const jsonType = view.getUint32(16, true);
  if (
    jsonType !== GLB_JSON_CHUNK_TYPE ||
    jsonLength < 2 ||
    jsonLength % 4 !== 0 ||
    jsonLength > buffer.byteLength - 20
  ) {
    throw new Error('This is not a valid glTF 2.0 binary (GLB) file.');
  }

  let document: GltfDocument;
  try {
    const jsonBytes = new Uint8Array(buffer, 20, jsonLength);
    document = parseGltfDocument(new TextDecoder().decode(jsonBytes).trim());
  } catch (cause) {
    if (cause instanceof Error && cause.message === 'This GLTF file is not valid JSON.') {
      throw new Error('This GLB file contains an invalid JSON chunk.');
    }
    throw cause;
  }

  let binaryChunk: Uint8Array | undefined;
  let offset = 20 + jsonLength;
  while (offset < buffer.byteLength) {
    if (offset + 8 > buffer.byteLength) {
      throw new Error('This GLB file contains a truncated chunk header.');
    }
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLength;
    if (
      chunkLength % 4 !== 0 ||
      !Number.isSafeInteger(chunkEnd) ||
      chunkEnd > buffer.byteLength
    ) {
      throw new Error('This GLB file contains an invalid chunk length.');
    }
    if (chunkType === 0x004e4942) {
      if (binaryChunk) {
        throw new Error('This GLB file contains more than one binary buffer chunk.');
      }
      binaryChunk = new Uint8Array(buffer, chunkStart, chunkLength);
    }
    offset = chunkEnd;
  }

  ensureSelfContainedGltfDocument(document, false);
  validateEmbeddedBufferLengths(
    document,
    (index, buffer) =>
      buffer.uri === undefined && index === 0 ? binaryChunk?.byteLength : undefined,
    true
  );
  validateGltfBufferRanges(document);
  estimateGltfGeometryBudget(document);
  validateGltfSparseIndexValues(document, (index, start, end) =>
    readEmbeddedBufferRange(document, index, start, end, binaryChunk)
  );
  validateGltfPrimitiveIndexValues(document, (index, start, end) =>
    readEmbeddedBufferRange(document, index, start, end, binaryChunk)
  );
  estimateTextureBudget(document, binaryChunk);
  return document;
}

export type ImportStage = 'reading' | 'validating' | 'parsing' | 'building';

export interface ImportProgress {
  stage: ImportStage;
  message: string;
}

export interface LoadModelOptions {
  signal?: AbortSignal;
  onProgress?: (progress: ImportProgress) => void;
}

function reportProgress(options: LoadModelOptions, stage: ImportStage, message: string): void {
  options.onProgress?.({ stage, message });
}

function createAbortError(): Error {
  const error = new Error('Model import cancelled.');
  error.name = 'AbortError';
  return error;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  throw signal.reason instanceof Error ? signal.reason : createAbortError();
}

function createObjectFromWorkerResult(result: WorkerModelResult): THREE.Group {
  const root = new THREE.Group();
  try {
    for (const item of result.meshes) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(item.positions, 3));
      if (item.normals) geometry.setAttribute('normal', new THREE.BufferAttribute(item.normals, 3));
      if (item.uvs) geometry.setAttribute('uv', new THREE.BufferAttribute(item.uvs, 2));
      if (item.indices) geometry.setIndex(new THREE.BufferAttribute(item.indices, 1));
      for (const group of item.groups) {
        geometry.addGroup(group.start, group.count, group.materialIndex);
      }

      const materials = item.materials.map((material) => new THREE.MeshStandardMaterial({
        color: material.color,
        opacity: material.opacity,
        transparent: material.transparent,
        metalness: material.metalness,
        roughness: material.roughness,
        side: material.side,
        vertexColors: material.vertexColors,
        flatShading: material.flatShading,
        wireframe: material.wireframe
      }));
      const mesh = new THREE.Mesh(
        geometry,
        materials.length > 1 ? materials : materials[0] ?? new THREE.MeshStandardMaterial()
      );
      mesh.name = item.name;
      root.add(mesh);
    }
    return root;
  } catch (cause) {
    disposeModel(root);
    throw cause;
  }
}

function validateFiniteGeometry(object: THREE.Object3D): void {
  let foundMesh = false;
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const geometry = child.geometry;
    const position = geometry.getAttribute('position');
    if (!position?.count) return;
    foundMesh = true;

    for (const attributeName of ['position', 'normal', 'uv']) {
      const attribute = geometry.getAttribute(attributeName);
      if (!attribute) continue;
      for (let index = 0; index < attribute.count; index += 1) {
        const values = [
          attribute.getX(index),
          ...(attribute.itemSize > 1 ? [attribute.getY(index)] : []),
          ...(attribute.itemSize > 2 ? [attribute.getZ(index)] : []),
          ...(attribute.itemSize > 3 ? [attribute.getW(index)] : [])
        ];
        if (values.some((value) => !Number.isFinite(value))) {
          throw new Error('This model contains non-finite geometry data.');
        }
      }
    }
  });

  if (!foundMesh) {
    throw new Error('No renderable mesh geometry was found in this file.');
  }
}

function parseObjOrStlOnMainThread(
  format: WorkerModelFormat,
  source: string | ArrayBuffer
): THREE.Object3D {
  if (format === 'obj') {
    if (typeof source !== 'string') throw new Error('The OBJ file could not be read as text.');
    estimateObjGeometryBudget(source);
    const object = new OBJLoader().parse(source);
    try {
      validateFiniteGeometry(object);
      return object;
    } catch (cause) {
      disposeModel(object);
      throw cause;
    }
  }

  if (typeof source === 'string') throw new Error('The STL file could not be read as binary data.');
  estimateStlGeometryBudget(source);
  const geometry = new STLLoader().parse(source);
  if (!geometry.getAttribute('position')?.count) {
    geometry.dispose();
    throw new Error('This STL file does not contain any triangle geometry.');
  }
  geometry.computeVertexNormals();
  const object = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: 0xb8b5c8, metalness: 0.25, roughness: 0.52 })
  );
  try {
    validateFiniteGeometry(object);
    return object;
  } catch (cause) {
    disposeModel(object);
    throw cause;
  }
}

async function parseObjOrStlInWorker(
  file: File,
  format: WorkerModelFormat,
  options: LoadModelOptions
): Promise<THREE.Object3D> {
  throwIfAborted(options.signal);
  reportProgress(options, 'reading', 'Reading model file…');
  const source: string | ArrayBuffer =
    format === 'obj' ? await file.text() : await file.arrayBuffer();
  throwIfAborted(options.signal);

  if (typeof Worker === 'undefined') {
    reportProgress(options, 'parsing', 'Background workers are unavailable; parsing on the main thread…');
    const fallback = parseObjOrStlOnMainThread(format, source);
    if (options.signal?.aborted) {
      disposeModel(fallback);
      throwIfAborted(options.signal);
    }
    return fallback;
  }

  reportProgress(options, 'validating', 'Checking geometry limits in the background…');
  const worker = new Worker(new URL('./model-import.worker.ts', import.meta.url), {
    type: 'module',
    name: 'meshspace-model-import'
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      options.signal?.removeEventListener('abort', handleAbort);
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
    };
    const fail = (cause: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(cause);
    };
    const handleAbort = () => fail(createAbortError());

    options.signal?.addEventListener('abort', handleAbort, { once: true });
    worker.onmessage = (event: MessageEvent<
      | { type: 'progress'; stage: 'validating' | 'parsing' | 'serializing' }
      | { type: 'result'; meshes: WorkerMeshData[] }
      | { type: 'error'; message: string }
    >) => {
      const message = event.data;
      if (message.type === 'progress') {
        const text = message.stage === 'validating'
          ? 'Checking geometry limits…'
          : message.stage === 'parsing'
            ? 'Parsing model in background…'
            : 'Preparing model geometry…';
        reportProgress(options, message.stage === 'serializing' ? 'building' : message.stage, text);
        return;
      }
      if (message.type === 'error') {
        fail(new Error(message.message));
        return;
      }

      if (settled) return;
      settled = true;
      cleanup();
      try {
        const object = createObjectFromWorkerResult({ meshes: message.meshes });
        if (options.signal?.aborted) {
          disposeModel(object);
          reject(createAbortError());
          return;
        }
        resolve(object);
      } catch (cause) {
        reject(cause instanceof Error ? cause : new Error('Could not construct the imported model.'));
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      fail(new Error('The background model parser stopped unexpectedly. Try importing the file again.'));
    };
    worker.onmessageerror = () => {
      fail(new Error('The background model parser returned unreadable geometry data.'));
    };

    if (options.signal?.aborted) {
      handleAbort();
      return;
    }

    if (source instanceof ArrayBuffer) {
      worker.postMessage({ format, source }, [source]);
    } else {
      worker.postMessage({ format, source });
    }
  });
}

function hasMesh(object: THREE.Object3D): boolean {
  let found = false;
  object.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry.getAttribute('position')?.count) {
      found = true;
    }
  });
  return found;
}

export async function loadModelFile(
  file: File,
  options: LoadModelOptions = {}
): Promise<THREE.Object3D> {
  throwIfAborted(options.signal);
  if (file.size === 0) {
    throw new Error('This model file is empty.');
  }

  if (file.size > MAX_MODEL_FILE_SIZE) {
    throw new Error('This file is larger than the 80 MB import limit.');
  }

  const extension = extensionOf(file.name);
  if (extension === 'step' || extension === 'stp') {
    throw new Error(
      'STEP CAD files are not supported by the MeshSpace viewer yet. Export the CAD model as GLB, STL or OBJ to view it here, and keep the STEP file as your editable CAD source.'
    );
  }

  if (!isSupportedFormat(extension)) {
    throw new Error('Unsupported model format. Choose GLB, self-contained GLTF, OBJ or STL.');
  }

  let object: THREE.Object3D;

  if (extension === 'glb') {
    reportProgress(options, 'reading', 'Reading GLB file…');
    const buffer = await file.arrayBuffer();
    throwIfAborted(options.signal);
    reportProgress(options, 'validating', 'Validating GLB structure and embedded resources…');
    ensureValidGlb(buffer);
    throwIfAborted(options.signal);
    reportProgress(options, 'parsing', 'Parsing GLB scene and embedded images…');
    const loader = await createGltfLoader();
    throwIfAborted(options.signal);
    object = (await awaitWithAbort(
      loader.parseAsync(buffer, ''),
      options.signal,
      (result) => disposeModel(result.scene)
    )).scene;
    if (options.signal?.aborted) {
      disposeModel(object);
      throwIfAborted(options.signal);
    }
    object.scale.multiplyScalar(GLTF_METERS_TO_MILLIMETERS);
  } else if (extension === 'gltf') {
    reportProgress(options, 'reading', 'Reading GLTF document…');
    const text = await file.text();
    throwIfAborted(options.signal);
    reportProgress(options, 'validating', 'Validating GLTF structure and embedded resources…');
    ensureSelfContainedGltf(text);
    throwIfAborted(options.signal);
    reportProgress(options, 'parsing', 'Parsing GLTF scene and embedded images…');
    const loader = await createGltfLoader();
    throwIfAborted(options.signal);
    object = (await awaitWithAbort(
      loader.parseAsync(text, ''),
      options.signal,
      (result) => disposeModel(result.scene)
    )).scene;
    if (options.signal?.aborted) {
      disposeModel(object);
      throwIfAborted(options.signal);
    }
    object.scale.multiplyScalar(GLTF_METERS_TO_MILLIMETERS);
  } else {
    object = await parseObjOrStlInWorker(file, extension, options);
    throwIfAborted(options.signal);
  }

  reportProgress(options, 'building', 'Checking the imported model…');
  if (!hasMesh(object)) {
    disposeModel(object);
    throw new Error('No renderable mesh geometry was found in this file.');
  }

  throwIfAborted(options.signal);
  return object;
}
/**
 * Releases GPU resources owned by a loaded model before it is replaced.
 * Textures and ImageBitmap instances need explicit cleanup as well as materials.
 */
export function disposeModel(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();

  object.traverse((child) => {
    if (
      child instanceof THREE.Mesh ||
      child instanceof THREE.Line ||
      child instanceof THREE.Points
    ) {
      geometries.add(child.geometry);
      const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
      childMaterials.forEach((material) => materials.add(material));
    }

    if (child instanceof THREE.SkinnedMesh) {
      // A Skeleton can be shared by multiple SkinnedMeshes. Dispose it once
      // after the entire object tree has been inspected.
      skeletons.add(child.skeleton);
    }
  });

  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }

    const uniforms = (material as THREE.ShaderMaterial).uniforms;
    if (uniforms) {
      for (const uniform of Object.values(uniforms)) {
        const value = uniform?.value;
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  }

  for (const texture of textures) {
    const image = texture.image as { close?: () => void } | null;
    if (image && typeof image.close === 'function') image.close();
    texture.dispose();
  }

  // Skeleton.dispose() releases both the active and previous bone textures.
  // It is required for skinned GLTF assets after Three.js has allocated GPU
  // skinning resources; material traversal does not discover these textures.
  skeletons.forEach((skeleton) => skeleton.dispose());

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
