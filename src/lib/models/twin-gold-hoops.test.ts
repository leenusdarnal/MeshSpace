import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createTwinGoldHoopDesign, createTwinGoldHoopWireframe } from './twin-gold-hoops';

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

describe('twin gold hoop design', () => {
  it('creates two overlapping upright gold hoops with nine wrap details each', () => {
    const model = createTwinGoldHoopDesign();
    expect(model.children).toHaveLength(2);

    for (const hoop of model.children) {
      expect(hoop).toBeInstanceOf(THREE.Group);
      expect(hoop.name).toMatch(/hoop/);
      const meshes = hoop.children.filter((child) => child instanceof THREE.Mesh);
      expect(meshes).toHaveLength(10);
      expect(meshes[0]?.name).toContain('polished gold hoop');
      expect(meshes.slice(1).every((mesh) => mesh.name.includes('wrap'))).toBe(true);
    }

    const bounds = new THREE.Box3().setFromObject(model);
    const dimensions = bounds.getSize(new THREE.Vector3());
    expect(dimensions.x).toBeGreaterThan(60);
    expect(dimensions.z).toBeGreaterThan(55);
    expect(dimensions.y).toBeGreaterThan(8);
    expect(model.name).toContain('image-based reconstruction');
    disposeObject(model);
  });

  it('uses metallic materials and keeps all decorative wrap groups individually named', () => {
    const model = createTwinGoldHoopDesign();
    const meshNames: string[] = [];
    const materials = new Set<THREE.Material>();
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      meshNames.push(child.name);
      const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
      childMaterials.forEach((material) => materials.add(material));
    });

    expect(meshNames.filter((name) => name.includes('wrap'))).toHaveLength(18);
    for (const material of materials) {
      expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);
      if (material instanceof THREE.MeshStandardMaterial) {
        expect(material.metalness).toBe(1);
      }
    }
    disposeObject(model);
  });

  it('adds a hidden wireframe overlay for both main hoop bodies', () => {
    const model = createTwinGoldHoopDesign();
    const wireframe = createTwinGoldHoopWireframe(model);
    expect(wireframe.visible).toBe(false);
    expect(wireframe.children).toHaveLength(2);
    for (const child of wireframe.children) {
      expect(child).toBeInstanceOf(THREE.LineSegments);
    }
    disposeObject(model);
    disposeObject(wireframe);
  });
});
