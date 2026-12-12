import { describe, expect, it } from 'vitest';
import { BANGLE_DIMENSIONS, createBanglePreview } from './bangle';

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
});
