/**
 * Returns the floor-grid Y coordinate below a centred model.
 * The minimum clearance keeps small models grounded while the proportional
 * clearance prevents the grid from touching large models.
 */
export function getGroundGridY(minY: number, maxDimension: number): number {
  if (!Number.isFinite(minY)) throw new RangeError('Model minimum Y must be finite.');
  if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
    throw new RangeError('Model maximum dimension must be finite and positive.');
  }

  return minY - Math.max(maxDimension * 0.006, 0.35);
}

/**
 * Returns a front-dominant three-quarter camera position at the requested scale.
 * The Z component remains dominant so the circular face stays readable.
 */
export function getDefaultCameraPosition(maxDimension: number): {
  x: number;
  y: number;
  z: number;
} {
  if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
    throw new RangeError('Camera scale must be finite and positive.');
  }

  return {
    x: maxDimension * 0.42,
    y: maxDimension * 0.3,
    z: maxDimension * 2.8
  };
}
