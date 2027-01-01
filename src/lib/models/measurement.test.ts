import { describe, expect, it } from 'vitest';
import { calculateAngleDegrees, convertMillimetres, formatMeasuredDistance } from './measurement';

describe('measurement formatting', () => {
  it('formats millimetres, centimetres and inches from the same model distance', () => {
    expect(formatMeasuredDistance(25.4, 'mm')).toBe('25.40 mm');
    expect(formatMeasuredDistance(25.4, 'cm')).toBe('2.54 cm');
    expect(formatMeasuredDistance(25.4, 'in')).toBe('1.00 in');
    expect(convertMillimetres(65, 'in')).toBeCloseTo(65 / 25.4);
  });

  it('does not invent a physical unit for unitless source formats', () => {
    expect(formatMeasuredDistance(12.345, 'source')).toBe('12.35 source units');
  });

  it('rejects invalid distances', () => {
    expect(() => formatMeasuredDistance(Number.NaN, 'mm')).toThrow(RangeError);
    expect(() => formatMeasuredDistance(-1, 'mm')).toThrow(RangeError);
    expect(() => convertMillimetres(Number.POSITIVE_INFINITY, 'cm')).toThrow(RangeError);
  });
});

describe('three-point angle measurement', () => {
  it('calculates right, straight and acute angles at the second point', () => {
    expect(calculateAngleDegrees({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toBeCloseTo(90);
    expect(calculateAngleDegrees({ x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeCloseTo(180);
    expect(calculateAngleDegrees({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 0 })).toBeCloseTo(45);
  });

  it('calculates angles from very large finite coordinates without overflow', () => {
    expect(
      calculateAngleDegrees(
        { x: 1e200, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1e200, z: 0 }
      )
    ).toBeCloseTo(90);
  });

  it('rejects coordinate differences that overflow to non-finite arms', () => {
    expect(() =>
      calculateAngleDegrees(
        { x: Number.MAX_VALUE, y: 0, z: 0 },
        { x: -Number.MAX_VALUE, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 }
      )
    ).toThrow(RangeError);
  });

  it('rejects non-finite and zero-length angle arms', () => {
    const origin = { x: 0, y: 0, z: 0 };
    expect(() => calculateAngleDegrees(origin, origin, { x: 1, y: 0, z: 0 })).toThrow(RangeError);
    expect(() => calculateAngleDegrees({ x: Number.NaN, y: 0, z: 0 }, origin, { x: 1, y: 0, z: 0 })).toThrow(RangeError);
  });
});
