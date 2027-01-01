import { describe, expect, it } from "vitest";
import { STUDIO_LIGHTING } from "./studio-lighting";

describe("studio lighting configuration", () => {
  it("provides a bright environment baseline for fully metallic materials", () => {
    expect(STUDIO_LIGHTING.environmentIntensity).toBeGreaterThan(1);
    expect(
      STUDIO_LIGHTING.directional.some(
        (light) => light.role === "key" && light.intensity >= 2,
      ),
    ).toBe(true);
    expect(STUDIO_LIGHTING.hemisphere.intensity).toBeGreaterThanOrEqual(0.65);
  });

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
    expect(STUDIO_LIGHTING.hemisphere.intensity).toBeGreaterThanOrEqual(0.65);
    expect(STUDIO_LIGHTING.environmentIntensity).toBeGreaterThanOrEqual(1.25);
    expect(
      STUDIO_LIGHTING.directional.every((light) => light.target[2] < 0),
    ).toBe(true);
    expect(STUDIO_LIGHTING.toneMappingExposure).toBe(1);
    expect(STUDIO_LIGHTING.environmentRotation).toEqual([0, 0, 0]);
  });
});
