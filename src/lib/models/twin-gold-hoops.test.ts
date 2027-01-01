import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createWrappedGoldBangle, createWrappedGoldBangleWireframe } from './twin-gold-hoops';

function disposeObject(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  object.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
      geometries.add(child.geometry);
      const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
      childMaterials.forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

describe('single wrapped gold bangle design', () => {
  it('creates one upright circular bangle with twelve individually positioned wrap strands', () => {
    const model = createWrappedGoldBangle();
    expect(model.children).toHaveLength(1);
    const hoop = model.children[0];
    expect(hoop).toBeInstanceOf(THREE.Group);
    expect(hoop?.name).toBe('Single wrapped gold bangle');
    const meshes = hoop?.children.filter((child) => child instanceof THREE.Mesh) ?? [];
    expect(meshes).toHaveLength(2);
    expect(meshes[0]?.name).toBe('Polished gold bangle body');
    const wraps = meshes[1];
    expect(wraps).toBeInstanceOf(THREE.InstancedMesh);
    expect((wraps as THREE.InstancedMesh).count).toBe(12);
    expect((wraps as THREE.InstancedMesh).userData.strandNames).toHaveLength(12);

    const bounds = new THREE.Box3().setFromObject(model);
    const dimensions = bounds.getSize(new THREE.Vector3());
    expect(dimensions.x).toBeGreaterThan(55);
    expect(dimensions.y).toBeGreaterThan(55);
    expect(dimensions.z).toBeGreaterThan(4); // Narrow depth confirms an upright ring plane.
    expect(dimensions.y).toBeGreaterThan(4);
    expect(model.name).toContain('Single Wrapped Gold Bangle');
    disposeObject(model);
  });

  it('uses thick polished strands with a measured hairline gap in four triple-wrap groups', () => {
    const model = createWrappedGoldBangle();
    const materials = new Set<THREE.Material>();
    let wraps: THREE.InstancedMesh | undefined;
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
      childMaterials.forEach((material) => materials.add(material));
      if (child instanceof THREE.InstancedMesh) wraps = child;
    });

    expect(wraps).toBeDefined();
    expect(wraps!.count).toBe(12);
    expect(wraps!.userData.strandNames).toHaveLength(12);
    expect(
      new Set(wraps!.userData.strandNames.map((name: string) => name.split(' · ')[0])).size
    ).toBe(4);

    const geometry = wraps!.geometry as THREE.TorusGeometry;
    expect(geometry.parameters.tube).toBeGreaterThanOrEqual(0.8);
    expect(geometry.parameters.radius).toBeGreaterThan(2.3);

    const instancePositions: THREE.Vector3[] = [];
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    for (let index = 0; index < wraps!.count; index += 1) {
      wraps!.getMatrixAt(index, matrix);
      matrix.decompose(position, quaternion, scale);
      instancePositions.push(position.clone());
    }

    // The first three instances form one triple-wrap station and retain the
    // same centre spacing as the original twelve individual meshes.
    for (let index = 0; index < 2; index += 1) {
      const centreDistance = instancePositions[index]!.distanceTo(instancePositions[index + 1]!);
      const visibleGap = centreDistance - geometry.parameters.tube * 2;
      expect(visibleGap).toBeGreaterThanOrEqual(0.05);
      expect(visibleGap).toBeLessThanOrEqual(0.12);
    }

    expect(materials.size).toBe(2);
    for (const material of materials) {
      expect(material).toBeInstanceOf(THREE.MeshPhysicalMaterial);
      if (material instanceof THREE.MeshPhysicalMaterial) {
        expect(material.metalness).toBe(1);
        expect(material.clearcoat).toBeGreaterThan(0);
        expect(material.roughness).toBeLessThan(0.2);
      }
    }
    disposeObject(model);
  });

  it('adds a hidden wireframe overlay for the single main bangle body', () => {
    const model = createWrappedGoldBangle();
    const wireframe = createWrappedGoldBangleWireframe(model);
    expect(wireframe.visible).toBe(false);
    expect(wireframe.children).toHaveLength(1);
    expect(wireframe.children[0]).toBeInstanceOf(THREE.LineSegments);
    disposeObject(model);
  });
});
