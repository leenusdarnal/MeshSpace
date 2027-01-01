import { Group, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  restoreModelOrientation,
  rotateModelAroundLocalAxis,
} from "./model-orientation";

describe("model orientation controls", () => {
  it.each([
    ["x", new Vector3(0, 1, 0), new Vector3(0, 0, 1)],
    ["y", new Vector3(0, 0, 1), new Vector3(1, 0, 0)],
    ["z", new Vector3(1, 0, 0), new Vector3(0, 1, 0)],
  ] as const)(
    "rotates the model around its local %s axis",
    (axis, source, expected) => {
      const model = new Group();
      model.position.set(12, 24, 36);

      rotateModelAroundLocalAxis(model, axis);

      const rotated = source.applyQuaternion(model.quaternion);
      expect(rotated.x).toBeCloseTo(expected.x);
      expect(rotated.y).toBeCloseTo(expected.y);
      expect(rotated.z).toBeCloseTo(expected.z);
      expect(model.position.toArray()).toEqual([12, 24, 36]);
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

  it("restores the model's saved orientation without changing its position", () => {
    const model = new Group();
    model.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
    model.position.set(4, 5, 6);
    const base = model.quaternion.clone();

    rotateModelAroundLocalAxis(model, "x");
    rotateModelAroundLocalAxis(model, "z");
    restoreModelOrientation(model, base);

    expect(model.quaternion.angleTo(base)).toBeCloseTo(0);
    expect(model.position.toArray()).toEqual([4, 5, 6]);
    expect(base.angleTo(new Quaternion().copy(base))).toBeCloseTo(0);
  });

  it("rejects invalid rotation amounts", () => {
    const model = new Group();
    expect(() => rotateModelAroundLocalAxis(model, "x", 0)).toThrow(RangeError);
    expect(() => rotateModelAroundLocalAxis(model, "y", Number.NaN)).toThrow(
      RangeError,
    );
  });
});
