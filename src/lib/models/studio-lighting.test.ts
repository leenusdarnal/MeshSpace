import { describe, expect, it } from "vitest";
import { STUDIO_LIGHTING } from "./studio-lighting";

describe("studio lighting configuration", () => {
  it("uses one fixed environment and a restrained three-light rig", () => {
    expect(STUDIO_LIGHTING.directional.map((light) => light.role)).toEqual([
      "key",
      "fill",
      "rim",
    ]);
    expect(STUDIO_LIGHTING.directional).toHaveLength(3);
    expect(
      STUDIO_LIGHTING.directional.every((light) => light.intensity > 0),
    ).toBe(true);
    expect(
      STUDIO_LIGHTING.directional.every((light) => light.intensity <= 2.5),
    ).toBe(true);
    expect(STUDIO_LIGHTING.hemisphere.intensity).toBeLessThan(0.7);
    expect(STUDIO_LIGHTING.environmentIntensity).toBeLessThanOrEqual(0.7);
    expect(
      STUDIO_LIGHTING.directional.every((light) => light.target[2] < 0),
    ).toBe(true);
    expect(STUDIO_LIGHTING.toneMappingExposure).toBe(1);
    expect(STUDIO_LIGHTING.environmentRotation).toEqual([0, 0, 0]);
  });
});
