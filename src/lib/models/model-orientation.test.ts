import {
  Box3,
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three";
import { describe, expect, it } from "vitest";
import {
  restoreModelOrientation,
  rotateModelAroundLocalAxis,
} from "./model-orientation";

function createOffsetModel() {
  const model = new Group();
  model.position.set(12, 24, 36);
  const mesh = new Mesh(
    new BoxGeometry(2, 4, 6),
    new MeshBasicMaterial(),
  );
  mesh.position.set(4, 2, -3);
  model.add(mesh);
  return model;
}

function getCenter(model: Group) {
  return new Box3().setFromObject(model).getCenter(new Vector3());
}

describe("model orientation controls", () => {
  it.each([
    ["x", new Vector3(0, 1, 0), new Vector3(0, 0, 1)],
    ["y", new Vector3(0, 0, 1), new Vector3(1, 0, 0)],
    ["z", new Vector3(1, 0, 0), new Vector3(0, 1, 0)],
  ] as const)(
    "rotates the model around its local %s axis",
    (axis, source, expected) => {
      const model = createOffsetModel();
      const centerBefore = getCenter(model);

      rotateModelAroundLocalAxis(model, axis);

      const rotated = source.applyQuaternion(model.quaternion);
      const centerAfter = getCenter(model);
      expect(rotated.x).toBeCloseTo(expected.x);
      expect(rotated.y).toBeCloseTo(expected.y);
      expect(rotated.z).toBeCloseTo(expected.z);
      expect(centerAfter.distanceTo(centerBefore)).toBeCloseTo(0);
      expect(model.quaternion.length()).toBeCloseTo(1);
    },
  );

  it("composes successive turns in model-local space", () => {
    const model = new Group();
    rotateModelAroundLocalAxis(model, "y");
    rotateModelAroundLocalAxis(model, "x");

    const right = new Vector3(1, 0, 0).applyQuaternion(model.quaternion);
    expect(right.x).toBeCloseTo(0);
    expect(right.y).toBeCloseTo(0);
    expect(right.z).toBeCloseTo(-1);
  });

  it("restores the saved orientation and original model center", () => {
    const model = createOffsetModel();
    const base = model.quaternion.clone();
    const basePosition = model.position.clone();
    const center = getCenter(model);

    rotateModelAroundLocalAxis(model, "x");
    rotateModelAroundLocalAxis(model, "z");
    restoreModelOrientation(model, base);

    expect(model.quaternion.angleTo(base)).toBeCloseTo(0);
    expect(model.position.distanceTo(basePosition)).toBeCloseTo(0);
    expect(getCenter(model).distanceTo(center)).toBeCloseTo(0);
  });

  it("rejects invalid rotation amounts", () => {
    const model = new Group();
    expect(() => rotateModelAroundLocalAxis(model, "x", 0)).toThrow(
      RangeError,
    );
    expect(() =>
      rotateModelAroundLocalAxis(model, "y", Number.NaN),
    ).toThrow(RangeError);
  });
});
