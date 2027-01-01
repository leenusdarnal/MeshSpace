import { Quaternion, Vector3, type Object3D } from "three";

/**
 * Convert the source wristwatch axes into the viewer's upright, front-facing
 * convention. The source dial normal is +Y and the strap's long axis is +Z.
 * First tip the strap upright, then rotate around the world-up axis so the
 * dial faces the default camera (+Z) without changing the upright axis.
 */
export function orientWristwatchForViewer(model: Object3D): void {
  const alignStrap = new Quaternion().setFromAxisAngle(
    new Vector3(1, 0, 0),
    -Math.PI / 2,
  );
  const faceDial = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    Math.PI,
  );

  model.quaternion.copy(faceDial).multiply(alignStrap);
}
