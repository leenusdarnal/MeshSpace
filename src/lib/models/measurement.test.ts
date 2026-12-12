import { describe, expect, it } from 'vitest';
import { convertMillimetres, formatMeasuredDistance } from './measurement';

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
