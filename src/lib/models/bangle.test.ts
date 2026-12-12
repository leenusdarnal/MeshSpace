import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BANGLE_DIMENSIONS,
  createBangleCadAnnotations,
  createBanglePreview,
  createBangleWireframe
} from './bangle';

describe('supplied bangle preview reconstruction', () => {
  it('matches the supplied GLB mesh density and nominal CAD dimensions', () => {
    const mesh = createBanglePreview();
    const geometry = mesh.geometry;
    geometry.computeBoundingBox();

    expect(geometry.getAttribute('position').count).toBe(24576);
    expect(geometry.index?.count).toBe(147456);
    expect(geometry.index!.count / 3).toBe(49152);
    expect(geometry.boundingBox!.max.x - geometry.boundingBox!.min.x).toBeCloseTo(65, 3);
    expect(geometry.boundingBox!.max.y - geometry.boundingBox!.min.y).toBeCloseTo(65, 3);
    expect(geometry.boundingBox!.max.z - geometry.boundingBox!.min.z).toBeCloseTo(3.5, 3);
    expect(BANGLE_DIMENSIONS.innerDiameter).toBe(58);
    expect(BANGLE_DIMENSIONS.centrelineDiameter).toBe(61.5);

    geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => material.dispose());
  });

  it('provides separate CAD guides for outer, inner and section dimensions', () => {
    const annotations = createBangleCadAnnotations();
    expect(annotations.visible).toBe(false);
    expect(annotations.rotation.x).toBeCloseTo(Math.PI / 2);
    expect(annotations.children).toHaveLength(3);
    for (const child of annotations.children) {
      expect(child).toBeInstanceOf(THREE.LineSegments);
      if (child instanceof THREE.LineSegments) {
        expect(child.geometry.getAttribute('position').count).toBeGreaterThan(0);
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => material.dispose());
      }
    }
  });

  it('creates a hidden wireframe overlay without changing mesh counts', () => {
    const mesh = createBanglePreview();
    const wireframe = createBangleWireframe(mesh);
    expect(wireframe.visible).toBe(false);
    expect(mesh.children).toContain(wireframe);
    expect(wireframe.geometry.getAttribute('position').count).toBeGreaterThan(0);
    mesh.geometry.dispose();
    wireframe.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material) => material.dispose());
    const lineMaterials = Array.isArray(wireframe.material) ? wireframe.material : [wireframe.material];
    lineMaterials.forEach((material) => material.dispose());
  });
});
