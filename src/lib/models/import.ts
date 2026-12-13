import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { MAX_MODEL_FILE_SIZE } from './library';
import {
  estimateGltfGeometryBudget,
  estimateObjGeometryBudget,
  estimateStlGeometryBudget
} from './resource-budget';\nimport { decodeDataUriBytes, estimateGltfTextureBudget } from './texture-budget';\n
const SUPPORTED_FORMATS = new Set(['glb', 'gltf', 'obj', 'stl']);
const GLTF_METERS_TO_MILLIMETERS = 1000;
const GLB_JSON_CHUNK_TYPE = 0x4e4f534a;

type GltfDocument = {
  asset?: { version?: string };
  buffers?: Array<{ uri?: string; byteLength?: number }>;
  bufferViews?: Array<{ buffer?: number; byteOffset?: number; byteLength?: number }>;
  images?: Array<{ uri?: string; bufferView?: number; mimeType?: string }>;
  accessors?: Array<{
    count?: number;
    componentType?: number;
    type?: string;
    sparse?: { count?: number; indices?: { componentType?: number } };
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

function extensionOf(name: string): string {
  return name.split('.').pop()?.trim().toLowerCase() ?? '';
}

function ensureSelfContainedGltfDocument(
  document: GltfDocument,
  requireBufferUri: boolean
): void {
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


function estimateTextureBudget(document: GltfDocument, binaryChunk?: Uint8Array): void {
  estimateGltfTextureBudget(document, (index) => {
    const buffer = document.buffers?.[index];
    if (!buffer) return undefined;
    if (typeof buffer.uri === 'string' && buffer.uri.startsWith('data:')) {
      const bytes = decodeDataUriBytes(buffer.uri);
      if (buffer.byteLength !== undefined && bytes.byteLength < buffer.byteLength) {
        throw new Error('This model contains a truncated embedded buffer.');
      }
      return bytes;
    }
    if (buffer.uri === undefined && index === 0 && binaryChunk) {
      if (buffer.byteLength !== undefined && binaryChunk.byteLength < buffer.byteLength) {
        throw new Error('This GLB file contains a truncated binary buffer.');
      }
      return binaryChunk;
    }
    return undefined;
  });
}
\nfunction parseGltfDocument(text: string): GltfDocument {
  try {
    return JSON.parse(text) as GltfDocument;
  } catch {
    throw new Error('This GLTF file is not valid JSON.');
  }
}

function ensureSelfContainedGltf(text: string): GltfDocument {
  const document = parseGltfDocument(text);
  ensureSelfContainedGltfDocument(document, true);
  estimateGltfGeometryBudget(document);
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
  estimateGltfGeometryBudget(document);
  estimateTextureBudget(document, binaryChunk);
  return document;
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

export async function loadModelFile(file: File): Promise<THREE.Object3D> {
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

  if (!SUPPORTED_FORMATS.has(extension)) {
    throw new Error('Unsupported model format. Choose GLB, self-contained GLTF, OBJ or STL.');
  }

  let object: THREE.Object3D;

  if (extension === 'glb') {
    const buffer = await file.arrayBuffer();
    ensureValidGlb(buffer);
    object = (await (await createGltfLoader()).parseAsync(buffer, '')).scene;
    object.scale.multiplyScalar(GLTF_METERS_TO_MILLIMETERS);
  } else if (extension === 'gltf') {
    const text = await file.text();
    ensureSelfContainedGltf(text);
    object = (await (await createGltfLoader()).parseAsync(text, '')).scene;
    object.scale.multiplyScalar(GLTF_METERS_TO_MILLIMETERS);
  } else if (extension === 'obj') {
    const text = await file.text();
    estimateObjGeometryBudget(text);
    object = new OBJLoader().parse(text);
  } else {
    const buffer = await file.arrayBuffer();
    estimateStlGeometryBudget(buffer);
    const geometry = new STLLoader().parse(buffer);
    if (!geometry.getAttribute('position')?.count) {
      geometry.dispose();
      throw new Error('This STL file does not contain any triangle geometry.');
    }
    geometry.computeVertexNormals();
    object = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0xb8b5c8, metalness: 0.25, roughness: 0.52 })
    );
  }

  if (!hasMesh(object)) {
    disposeModel(object);
    throw new Error('No renderable mesh geometry was found in this file.');
  }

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

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
