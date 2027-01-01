import { Quaternion, Vector3, type Object3D } from "three";

export type ModelOrientationAxis = "x" | "y" | "z";

const LOCAL_AXES: Record<ModelOrientationAxis, Vector3> = {
  x: new Vector3(1, 0, 0),
  y: new Vector3(0, 1, 0),
  z: new Vector3(0, 0, 1),
};

/** Rotate the model around one of its own local axes without moving the camera. */
export function rotateModelAroundLocalAxis(
  model: Object3D,
  axis: ModelOrientationAxis,
  degrees = 90,
): void {
  if (!Number.isFinite(degrees) || degrees === 0) {
    throw new RangeError("Model rotation must be a finite, non-zero angle.");
  }

  const delta = new Quaternion().setFromAxisAngle(
    LOCAL_AXES[axis],
    (degrees * Math.PI) / 180,
  );
  model.quaternion.multiply(delta).normalize();
  model.updateMatrixWorld(true);
}

/** Restore an object's saved model-space orientation without changing its position. */
export function restoreModelOrientation(
  model: Object3D,
  orientation: Quaternion,
): void {
  model.quaternion.copy(orientation).normalize();
  model.updateMatrixWorld(true);
}
