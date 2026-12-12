import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { inspectModel } from './inspect';

describe('model inspector', () => {
  it('reports world-space bounds and geometry counts', () => {
    const scene = new THREE.Group();
    const material = new THREE.MeshStandardMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6), material);
    mesh.position.set(5, -2, 3);
    scene.add(mesh);

    expect(inspectModel(scene)).toEqual({
      width: 2, height: 4, depth: 6,
      meshCount: 1, materialCount: 1, vertexCount: 24, triangleCount: 12
    });
    mesh.geometry.dispose();
    material.dispose();
  });

  it('returns zero values for an empty group', () => {
    expect(inspectModel(new THREE.Group())).toEqual({
      width: 0, height: 0, depth: 0,
      meshCount: 0, materialCount: 0, vertexCount: 0, triangleCount: 0
    });
  });

  it('counts unique materials across meshes', () => {
    const group = new THREE.Group();
    const shared = new THREE.MeshStandardMaterial();
    const extra = new THREE.MeshBasicMaterial();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), shared));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [shared, extra]));

    expect(inspectModel(group).materialCount).toBe(2);
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => material.dispose());
      }
    });
  });
});
