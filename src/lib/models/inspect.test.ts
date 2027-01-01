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

  it('counts only the indexed elements inside the active draw range', () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        1, 1, 0, 2, 1, 0, 1, 2, 0
      ], 3)
    );
    geometry.setIndex([0, 1, 2, 3, 4, 5]);
    geometry.setDrawRange(3, 3);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());

    expect(inspectModel(mesh)).toMatchObject({
      vertexCount: 3,
      triangleCount: 1
    });
    geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  });

  it('counts grouped geometry only where groups intersect the draw range', () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        1, 1, 0, 2, 1, 0, 1, 2, 0
      ], 3)
    );
    geometry.setIndex([0, 1, 2, 3, 4, 5]);
    geometry.addGroup(0, 3, 0);
    geometry.addGroup(3, 3, 1);
    geometry.setDrawRange(3, 3);
    const mesh = new THREE.Mesh(geometry, [
      new THREE.MeshBasicMaterial(),
      new THREE.MeshStandardMaterial()
    ]);

    expect(inspectModel(mesh)).toMatchObject({
      materialCount: 2,
      vertexCount: 3,
      triangleCount: 1
    });
    geometry.dispose();
    (mesh.material as THREE.Material[]).forEach((material) => material.dispose());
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
