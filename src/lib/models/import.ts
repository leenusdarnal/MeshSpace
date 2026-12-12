import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { MAX_MODEL_FILE_SIZE } from './library';

const SUPPORTED_FORMATS = new Set(['glb', 'gltf', 'obj', 'stl']);
const GLTF_METERS_TO_MILLIMETERS = 1000;

async function createGltfLoader(): Promise<GLTFLoader> {
  // Keep the decoder in its own lazy-loaded chunk; it is not needed for OBJ/STL.
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
}

function extensionOf(name: string): string {
  return name.split('.').pop()?.trim().toLowerCase() ?? '';
}

function ensureSelfContainedGltf(text: string): void {
  let document: {
    asset?: { version?: string };
    buffers?: Array<{ uri?: string }>;
    images?: Array<{ uri?: string }>;
  };

  try {
    document = JSON.parse(text) as typeof document;
  } catch {
    throw new Error('This GLTF file is not valid JSON.');
  }

  if (document.asset?.version !== '2.0') {
    throw new Error('Only glTF 2.0 files are supported.');
  }

  const externalBuffer = (document.buffers ?? []).some(
    (buffer) => typeof buffer.uri !== 'string' || !buffer.uri.toLowerCase().startsWith('data:')
  );
  const externalImage = (document.images ?? []).some(
    (image) => image.uri !== undefined && !image.uri.toLowerCase().startsWith('data:')
  );

  if (externalBuffer || externalImage) {
    throw new Error(
      'This GLTF references external buffers or textures. MeshSpace currently accepts self-contained GLTF files only. Export the model as a GLB to include its resources.'
    );
  }
}

function ensureValidGlb(buffer: ArrayBuffer): void {
  if (buffer.byteLength < 20) {
    throw new Error('This GLB file is incomplete.');
  }

  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);

  if (magic !== 0x46546c67 || version !== 2 || declaredLength !== buffer.byteLength) {
    throw new Error('This is not a valid glTF 2.0 binary (GLB) file.');
  }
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
    object = new OBJLoader().parse(await file.text());
  } else {
    const geometry = new STLLoader().parse(await file.arrayBuffer());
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
