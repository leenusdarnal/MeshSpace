import { Group, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { orientWristwatchForViewer } from "./showcase-orientation";

describe("wristwatch showcase orientation", () => {
  it("keeps the strap upright and turns the dial toward the default camera", () => {
    const model = new Group();

    orientWristwatchForViewer(model);

    const dialNormal = new Vector3(0, 1, 0).applyEuler(model.rotation);
    const strapUp = new Vector3(0, 0, 1).applyEuler(model.rotation);

    expect(dialNormal.x).toBeCloseTo(0);
    expect(dialNormal.y).toBeCloseTo(0);
    expect(dialNormal.z).toBeCloseTo(1);
    expect(strapUp.x).toBeCloseTo(0);
    expect(strapUp.y).toBeCloseTo(1);
    expect(strapUp.z).toBeCloseTo(0);
  });

  it("uses a stable XYZ rotation order for the startup model", () => {
    const model = new Group();

    orientWristwatchForViewer(model);

    expect(model.rotation.order).toBe("XYZ");
    expect(model.rotation.x).toBeCloseTo(-Math.PI / 2);
    expect(model.rotation.y).toBeCloseTo(Math.PI);
    expect(model.rotation.z).toBeCloseTo(0);
  });
});
