import * as THREE from 'three';

export interface ModelStats {
  width: number;
  height: number;
  depth: number;
  meshCount: number;
  materialCount: number;
  vertexCount: number;
  triangleCount: number;
}

/**
 * Summarises mesh geometry and world-space bounds.
 * Dimensions use scene units; source formats do not guarantee a shared unit scale.
 */
export function inspectModel(object: THREE.Object3D): ModelStats {
  object.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(object);
  const dimensions = bounds.isEmpty() ? new THREE.Vector3() : bounds.getSize(new THREE.Vector3());

  let meshCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  const materials = new Set<THREE.Material>();

  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    meshCount += 1;

    const geometry = child.geometry;
    const positions = geometry.getAttribute('position');
    const availableVertices = positions?.count ?? 0;
    const elementCount = geometry.index?.count ?? availableVertices;
    const rangeStart = Math.max(0, Math.min(geometry.drawRange.start, elementCount));
    const rangeEnd = Math.min(
      elementCount,
      Number.isFinite(geometry.drawRange.count)
        ? rangeStart + Math.max(0, geometry.drawRange.count)
        : elementCount
    );
    const countInRange = (start: number, count: number) => {
      const from = Math.max(rangeStart, start);
      const to = Math.min(rangeEnd, start + count);
      return Math.max(0, to - from);
    };
    const groups: Array<{ start: number; count: number }> = geometry.groups.length > 0
      ? geometry.groups
      : [{ start: 0, count: elementCount }];
    const renderedElements = groups.reduce(
      (total, group) => total + countInRange(group.start, group.count),
      0
    );
    vertexCount += Math.min(availableVertices, renderedElements);
    triangleCount += groups.reduce(
      (total, group) => total + Math.floor(countInRange(group.start, group.count) / 3),
      0
    );

    const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
    childMaterials.forEach((material) => materials.add(material));
  });

  return {
    width: dimensions.x,
    height: dimensions.y,
    depth: dimensions.z,
    meshCount,
    materialCount: materials.size,
    vertexCount,
    triangleCount
  };
}
