import { describe, expect, it } from 'vitest';
import { getDefaultCameraPosition, getFloorGridDimensions, getGroundGridY, getRendererPixelRatio } from './viewer-layout';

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

describe('viewer floor grid scale', () => {
  it('scales the floor footprint directly with compact model dimensions', () => {
    expect(getFloorGridDimensions(20)).toEqual({ size: 80, divisions: 16 });
  });

  it('expands the floor with bangle and larger model dimensions', () => {
    const bangleGrid = getFloorGridDimensions(65);
    const largerGrid = getFloorGridDimensions(120);

    expect(bangleGrid.size).toBe(260);
    expect(bangleGrid.divisions).toBe(52);
    expect(largerGrid.size).toBeGreaterThan(bangleGrid.size);
    expect(largerGrid.divisions).toBeGreaterThan(bangleGrid.divisions);
  });

  it('caps line complexity for very large imported models', () => {
    expect(getFloorGridDimensions(1000)).toEqual({ size: 4000, divisions: 240 });
  });

  it('rejects invalid floor-grid dimensions', () => {
    expect(() => getFloorGridDimensions(0)).toThrow(RangeError);
    expect(() => getFloorGridDimensions(Number.NaN)).toThrow(RangeError);
    expect(() => getFloorGridDimensions(Number.POSITIVE_INFINITY)).toThrow(RangeError);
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

describe('renderer pixel ratio', () => {
  it('caps high-density mobile rendering to reduce GPU fill cost', () => {
    expect(getRendererPixelRatio(3, 390)).toBe(1.25);
  });

  it('uses a balanced cap for tablet-sized viewports', () => {
    expect(getRendererPixelRatio(2, 768)).toBe(1.4);
  });

  it('keeps desktop rendering crisp without excessive supersampling', () => {
    expect(getRendererPixelRatio(2.5, 1440)).toBe(1.5);
  });

  it('does not upscale displays whose native ratio is below the cap', () => {
    expect(getRendererPixelRatio(1, 390)).toBe(1);
  });

  it('rejects invalid device or viewport measurements', () => {
    expect(() => getRendererPixelRatio(0, 390)).toThrow(RangeError);
    expect(() => getRendererPixelRatio(2, 0)).toThrow(RangeError);
  });
});
