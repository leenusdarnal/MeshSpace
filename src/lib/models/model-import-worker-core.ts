import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { estimateObjGeometryBudget, estimateStlGeometryBudget } from './resource-budget';

export type WorkerModelFormat = 'obj' | 'stl';

export interface WorkerMaterialData {
  color: number;
  opacity: number;
  transparent: boolean;
  metalness: number;
  roughness: number;
  side: THREE.Side;
  vertexColors: boolean;
  flatShading: boolean;
  wireframe: boolean;
}

export interface WorkerMeshData {
  name: string;
  positions: Float32Array;
  normals?: Float32Array;
  uvs?: Float32Array;
  indices?: Uint16Array | Uint32Array;
  groups: Array<{ start: number; count: number; materialIndex: number }>;
  materials: WorkerMaterialData[];
}

export interface WorkerModelResult {
  meshes: WorkerMeshData[];
}

function copyAttribute(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array {
  const values = new Float32Array(attribute.count * attribute.itemSize);
  for (let index = 0; index < attribute.count; index += 1) {
    for (let component = 0; component < attribute.itemSize; component += 1) {
      const value = component === 0
        ? attribute.getX(index)
        : component === 1
          ? attribute.getY(index)
          : component === 2
            ? attribute.getZ(index)
            : attribute.getW(index);
      if (!Number.isFinite(value)) {
        throw new Error('This model contains non-finite geometry data.');
      }
      values[index * attribute.itemSize + component] = value;
    }
  }
  return values;
}

function serializeMaterial(material: THREE.Material): WorkerMaterialData {
  const candidate = material as THREE.MeshStandardMaterial;
  return {
    color: candidate.color?.getHex() ?? 0xb8b5c8,
    opacity: material.opacity,
    transparent: material.transparent,
    metalness: candidate.metalness ?? 0,
    roughness: candidate.roughness ?? 0.8,
    side: material.side,
    vertexColors: candidate.vertexColors ?? false,
    flatShading: candidate.flatShading ?? false,
    wireframe: 'wireframe' in material && typeof material.wireframe === 'boolean' ? material.wireframe : false
  };
}

function toTransferableFloatAttribute(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute
): Float32Array {
  if (
    attribute instanceof THREE.BufferAttribute &&
    attribute.array instanceof Float32Array &&
    !attribute.normalized
  ) {
    for (const value of attribute.array) {
      if (!Number.isFinite(value)) {
        throw new Error('This model contains non-finite geometry data.');
      }
    }
    return attribute.array;
  }
  return copyAttribute(attribute);
}

function serializeMesh(mesh: THREE.Mesh): WorkerMeshData | undefined {
  const geometry = mesh.geometry;
  try {
    // OBJLoader and STLLoader create per-mesh geometries. Mutate these worker-owned
    // buffers in place so transfer does not require a second full geometry copy.
    geometry.applyMatrix4(mesh.matrixWorld);

    const position = geometry.getAttribute('position');
    if (!position?.count) return undefined;

    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const indexArray = geometry.getIndex()?.array;
    const indices =
      indexArray instanceof Uint16Array || indexArray instanceof Uint32Array
        ? indexArray
        : indexArray
          ? Uint16Array.from(indexArray)
          : undefined;

    const result: WorkerMeshData = {
      name: mesh.name || 'Imported mesh',
      positions: toTransferableFloatAttribute(position),
      normals: toTransferableFloatAttribute(geometry.getAttribute('normal')),
      groups: geometry.groups.map((group) => ({
        start: group.start,
        count: group.count,
        materialIndex: group.materialIndex ?? 0
      })),
      materials: materials.map(serializeMaterial)
    };

    const uv = geometry.getAttribute('uv');
    if (uv) result.uvs = toTransferableFloatAttribute(uv);
    if (indices) result.indices = indices;

    return result;
  } finally {
    geometry.dispose();
  }
}
function serializeObject(root: THREE.Object3D): WorkerModelResult {
  root.updateMatrixWorld(true);
  const meshes: WorkerMeshData[] = [];
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const serialized = serializeMesh(child);
      if (serialized) meshes.push(serialized);
    }
  });

  if (meshes.length === 0) {
    throw new Error('No renderable mesh geometry was found in this file.');
  }

  return { meshes };
}

/** Parse OBJ/STL in a worker and return only transferable geometry data. */
export function parseModelInWorker(
  format: WorkerModelFormat,
  source: string | ArrayBuffer,
  onStage?: (stage: 'validating' | 'parsing' | 'serializing') => void
): WorkerModelResult {
  let root: THREE.Object3D;

  if (format === 'obj') {
    if (typeof source !== 'string') {
      throw new Error('The OBJ worker received an invalid text payload.');
    }
    onStage?.('validating');
    estimateObjGeometryBudget(source);
    onStage?.('parsing');
    root = new OBJLoader().parse(source);
  } else {
    if (typeof source === 'string') {
      throw new Error('The STL worker received an invalid binary payload.');
    }
    onStage?.('validating');
    estimateStlGeometryBudget(source);
    onStage?.('parsing');
    const geometry = new STLLoader().parse(source);
    if (!geometry.getAttribute('position')?.count) {
      geometry.dispose();
      throw new Error('This STL file does not contain any triangle geometry.');
    }
    geometry.computeVertexNormals();
    root = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: 0xb8b5c8, metalness: 0.25, roughness: 0.52 })
    );
  }

  onStage?.('serializing');
  return serializeObject(root);
}

export function getWorkerTransferables(result: WorkerModelResult): ArrayBuffer[] {
  const transferables = new Set<ArrayBuffer>();
  for (const mesh of result.meshes) {
    transferables.add(mesh.positions.buffer as ArrayBuffer);
    if (mesh.normals) transferables.add(mesh.normals.buffer as ArrayBuffer);
    if (mesh.uvs) transferables.add(mesh.uvs.buffer as ArrayBuffer);
    if (mesh.indices) transferables.add(mesh.indices.buffer as ArrayBuffer);
  }
  return [...transferables];
}
