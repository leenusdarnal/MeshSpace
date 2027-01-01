import { Box3, Quaternion, Vector3, type Object3D } from "three";

export type ModelOrientationAxis = "x" | "y" | "z";

const LOCAL_AXES: Record<ModelOrientationAxis, Vector3> = {
  x: new Vector3(1, 0, 0),
  y: new Vector3(0, 1, 0),
  z: new Vector3(0, 0, 1),
};

type ModelCenter = {
  parentSpace: Vector3;
  localSpace: Vector3;
};

function getModelCenter(model: Object3D): ModelCenter | undefined {
  model.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(model);
  if (bounds.isEmpty()) return undefined;

  const worldCenter = bounds.getCenter(new Vector3());
  const parentSpace = model.parent
    ? model.parent.worldToLocal(worldCenter.clone())
    : worldCenter.clone();

  return {
    parentSpace,
    localSpace: model.worldToLocal(worldCenter.clone()),
  };
}

function applyOrientationAroundCenter(
  model: Object3D,
  orientation: Quaternion,
  center: ModelCenter | undefined,
): void {
  model.quaternion.copy(orientation).normalize();
  if (center) {
    const offset = center.localSpace
      .clone()
      .multiply(model.scale)
      .applyQuaternion(model.quaternion);
    model.position.copy(center.parentSpace.clone().sub(offset));
  }
  model.updateWorldMatrix(true, true);
}

/** Rotate the model around its own local axis, keeping its visual center fixed. */
export function rotateModelAroundLocalAxis(
  model: Object3D,
  axis: ModelOrientationAxis,
  degrees = 90,
): void {
  if (!Number.isFinite(degrees) || degrees === 0) {
    throw new RangeError("Model rotation must be a finite, non-zero angle.");
  }

  const center = getModelCenter(model);
  const nextOrientation = model.quaternion
    .clone()
    .multiply(
      new Quaternion().setFromAxisAngle(
        LOCAL_AXES[axis],
        (degrees * Math.PI) / 180,
      ),
    );
  applyOrientationAroundCenter(model, nextOrientation, center);
}

/** Restore a saved model-space orientation without changing its visual center. */
export function restoreModelOrientation(
  model: Object3D,
  orientation: Quaternion,
): void {
  const center = getModelCenter(model);
  applyOrientationAroundCenter(model, orientation, center);
}
