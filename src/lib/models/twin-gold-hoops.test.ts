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
  it('creates one upright circular bangle with twelve individually named wrap strands', () => {
    const model = createWrappedGoldBangle();
    expect(model.children).toHaveLength(1);
    const hoop = model.children[0];
    expect(hoop).toBeInstanceOf(THREE.Group);
    expect(hoop?.name).toBe('Single wrapped gold bangle');
    const meshes = hoop?.children.filter((child) => child instanceof THREE.Mesh) ?? [];
    expect(meshes).toHaveLength(13);
    expect(meshes[0]?.name).toBe('Polished gold bangle body');
    expect(meshes.slice(1).every((mesh) => mesh.name.includes('Triple wrap'))).toBe(true);

    const bounds = new THREE.Box3().setFromObject(model);
    const dimensions = bounds.getSize(new THREE.Vector3());
    expect(dimensions.x).toBeGreaterThan(55);
    expect(dimensions.z).toBeGreaterThan(55);
    expect(dimensions.y).toBeGreaterThan(50); // Upright viewer pose, not a flat tabletop oval.
    expect(dimensions.y).toBeGreaterThan(4);
    expect(model.name).toContain('Single Wrapped Gold Bangle');
    disposeObject(model);
  });

  it('uses polished metallic physical materials and four groups of triple wraps', () => {
    const model = createWrappedGoldBangle();
    const names: string[] = [];
    const materials = new Set<THREE.Material>();
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      names.push(child.name);
      const childMaterials = Array.isArray(child.material) ? child.material : [child.material];
      childMaterials.forEach((material) => materials.add(material));
    });

    expect(names.filter((name) => name.includes('Triple wrap'))).toHaveLength(12);
    const wrapMeshes: THREE.Mesh[] = [];
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.name.includes('Triple wrap')) wrapMeshes.push(child);
    });
    for (const wrap of wrapMeshes) {
      const geometry = wrap.geometry as THREE.TorusGeometry;
      expect(geometry.parameters.tube).toBeGreaterThanOrEqual(0.33);
      expect(geometry.parameters.radius).toBeGreaterThan(2.3);
    }
    expect(new Set(names.filter((name) => name.includes('Triple wrap')).map((name) => name.split(' · ')[0])).size).toBe(4);

    // Each station must have three visibly separated coils, not three overlapping wires.
    for (let station = 1; station <= 4; station += 1) {
      const strands = wrapMeshes
        .filter((wrap) => wrap.name.startsWith('Triple wrap ' + station + ' ·'))
        .sort((a, b) => a.position.distanceTo(new THREE.Vector3()) - b.position.distanceTo(new THREE.Vector3()));
      expect(strands).toHaveLength(3);
      expect(strands[0]!.position.distanceTo(strands[1]!.position)).toBeGreaterThan(1.8);
      expect(strands[1]!.position.distanceTo(strands[2]!.position)).toBeGreaterThan(1.3);
    }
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
