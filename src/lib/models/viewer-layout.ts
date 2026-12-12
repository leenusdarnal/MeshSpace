/**
 * Returns a floor-grid Y coordinate below a model that has been centred at the origin.
 * Keeping a small clearance prevents the grid from visually cutting through upright models.
 */
export function getGroundGridY(minY: number, clearance = 1.25): number {
  if (!Number.isFinite(minY)) throw new RangeError('Model minimum Y must be finite.');
  if (!Number.isFinite(clearance) || clearance < 0) {
    throw new RangeError('Ground-grid clearance must be a finite non-negative number.');
  }
  return minY - clearance;
}
