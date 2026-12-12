import { describe, expect, it } from 'vitest';
import { getDefaultCameraPosition, getGroundGridY } from './viewer-layout';

describe('viewer ground plane placement', () => {
  it('keeps the grid just below a bangle-sized model', () => {
    expect(getGroundGridY(-30.3, 65)).toBeCloseTo(-30.69);
  });

  it('uses a minimum clearance for compact models', () => {
    expect(getGroundGridY(-1.75, 20)).toBeCloseTo(-2.1);
  });

  it('scales the clearance for large models', () => {
    expect(getGroundGridY(-120, 1000)).toBeCloseTo(-126);
  });

  it('rejects invalid model bounds and dimensions', () => {
    expect(() => getGroundGridY(Number.NaN, 10)).toThrow(RangeError);
    expect(() => getGroundGridY(-1, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => getGroundGridY(-1, 0)).toThrow(RangeError);
  });
});

describe('default viewer camera', () => {
  it('keeps the bangle face dominant with a shallow three-quarter angle', () => {
    const camera = getDefaultCameraPosition(100);

    expect(camera).toEqual({ x: 42, y: 30, z: 280 });
    expect(camera.z).toBeGreaterThan(camera.x * 6);
    expect(camera.z).toBeGreaterThan(camera.y * 8);
  });

  it('rejects invalid camera scales', () => {
    expect(() => getDefaultCameraPosition(0)).toThrow(RangeError);
    expect(() => getDefaultCameraPosition(Number.NaN)).toThrow(RangeError);
  });
});
