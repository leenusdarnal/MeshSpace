import { describe, expect, it } from 'vitest';
import { getGroundGridY } from './viewer-layout';

describe('viewer ground plane placement', () => {
  it('places the grid below the lowest point of an upright bangle', () => {
    expect(getGroundGridY(-30.3)).toBeCloseTo(-31.55);
  });

  it('keeps the grid below shallow models without crossing their geometry', () => {
    expect(getGroundGridY(-1.75)).toBeCloseTo(-3);
  });

  it('supports an explicit clearance for unusually large or delicate models', () => {
    expect(getGroundGridY(-12, 2.5)).toBeCloseTo(-14.5);
  });
});
