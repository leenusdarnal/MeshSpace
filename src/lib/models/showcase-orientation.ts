import { Quaternion, Vector3, type Object3D } from "three";
import { rotateModelAroundLocalAxis } from "./model-orientation";

/**
 * Convert the source wristwatch axes into the viewer's upright, front-facing
 * convention. The source dial normal is +Y and the strap's long axis is +Z.
 * Normalize the source axes into the viewer pose, then apply the approved
 * local X +90° correction to match the intended product reference pose.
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
  rotateModelAroundLocalAxis(model, "x", 90);
}
