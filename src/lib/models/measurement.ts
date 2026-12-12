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
