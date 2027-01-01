export type MeasurementUnit = 'mm' | 'cm' | 'in' | 'source';

/**
 * Formats a distance in the model's working unit.
 * MeshSpace converts glTF metres to millimetres; OBJ/STL values are left in source units.
 */
export function formatMeasuredDistance(distance: number, unit: MeasurementUnit): string {
  if (!Number.isFinite(distance) || distance < 0) {
    throw new RangeError('A measured distance must be a finite, non-negative number.');
  }

  if (unit === 'source') return `${distance.toFixed(2)} source units`;
  const value = unit === 'cm' ? distance / 10 : unit === 'in' ? distance / 25.4 : distance;
  return `${value.toFixed(2)} ${unit}`;
}

export function convertMillimetres(distance: number, unit: Exclude<MeasurementUnit, 'source'>): number {
  if (!Number.isFinite(distance)) {
    throw new RangeError('A measurement must be finite.');
  }
  if (unit === 'cm') return distance / 10;
  if (unit === 'in') return distance / 25.4;
  return distance;
}


export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

/** Returns the smaller angle A–vertex–C in degrees (0 through 180). */
export function calculateAngleDegrees(
  a: Vector3Like,
  vertex: Vector3Like,
  c: Vector3Like
): number {
  const ab = { x: a.x - vertex.x, y: a.y - vertex.y, z: a.z - vertex.z };
  const cb = { x: c.x - vertex.x, y: c.y - vertex.y, z: c.z - vertex.z };
  const values = [ab.x, ab.y, ab.z, cb.x, cb.y, cb.z];
  if (!values.every(Number.isFinite)) {
    throw new RangeError('Angle points must contain finite coordinates.');
  }

  if (![ab.x, ab.y, ab.z, cb.x, cb.y, cb.z].every(Number.isFinite)) {
    throw new RangeError('Angle arms must have finite lengths.');
  }
  const lengthAB = Math.hypot(ab.x, ab.y, ab.z);
  const lengthCB = Math.hypot(cb.x, cb.y, cb.z);
  if (lengthAB <= Number.EPSILON || lengthCB <= Number.EPSILON) {
    throw new RangeError('An angle needs three distinct points and two non-zero arms.');
  }

  // Normalize before the dot product so large but finite coordinates do not
  // overflow while squaring or multiplying the arm components.
  const dot =
    (ab.x / lengthAB) * (cb.x / lengthCB) +
    (ab.y / lengthAB) * (cb.y / lengthCB) +
    (ab.z / lengthAB) * (cb.z / lengthCB);
  const cosine = Math.min(1, Math.max(-1, dot));
  return (Math.acos(cosine) * 180) / Math.PI;
}
