import type { Object3D } from 'three';

/**
 * Convert the source wristwatch axes into the viewer's upright, front-facing
 * convention. The source dial normal is +Y and the strap's long axis is +Z.
 * The quarter-turn makes the strap vertical; the half-turn then brings the
 * dial normal toward the viewer (+Z) without changing that upright axis.
 */
export function orientWristwatchForViewer(model: Object3D): void {
  model.rotation.order = 'XYZ';
  model.rotation.set(-Math.PI / 2, Math.PI, 0);
}
