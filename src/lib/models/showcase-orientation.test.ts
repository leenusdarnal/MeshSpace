import { Group, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { orientWristwatchForViewer } from "./showcase-orientation";

describe("wristwatch showcase orientation", () => {
  it("uses the approved local X +90° reference pose after axis normalization", () => {
    const model = new Group();

    const alignStrap = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      -Math.PI / 2,
    );
    const faceDial = new Quaternion().setFromAxisAngle(
      new Vector3(0, 1, 0),
      Math.PI,
    );
    const referenceCorrection = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      Math.PI / 2,
    );
    const expected = faceDial
      .clone()
      .multiply(alignStrap)
      .multiply(referenceCorrection);

    orientWristwatchForViewer(model);

    expect(model.quaternion.angleTo(expected)).toBeCloseTo(0);
    expect(model.quaternion.length()).toBeCloseTo(1);
  });
});
