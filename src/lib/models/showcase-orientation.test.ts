import { Group, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { orientWristwatchForViewer } from "./showcase-orientation";

describe("wristwatch showcase orientation", () => {
  it("keeps the strap upright and turns the dial toward the default camera", () => {
    const model = new Group();

    orientWristwatchForViewer(model);

    const dialNormal = new Vector3(0, 1, 0).applyQuaternion(model.quaternion);
    const strapUp = new Vector3(0, 0, 1).applyQuaternion(model.quaternion);

    expect(dialNormal.x).toBeCloseTo(0);
    expect(dialNormal.y).toBeCloseTo(0);
    expect(dialNormal.z).toBeCloseTo(1);
    expect(strapUp.x).toBeCloseTo(0);
    expect(strapUp.y).toBeCloseTo(1);
    expect(strapUp.z).toBeCloseTo(0);
    expect(model.quaternion.length()).toBeCloseTo(1);
  });
});
