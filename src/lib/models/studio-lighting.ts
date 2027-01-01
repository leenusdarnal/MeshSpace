export const STUDIO_LIGHTING = {
  toneMappingExposure: 1,
  environmentIntensity: 0.78,
  environmentRotation: [0, 0, 0] as const,
  hemisphere: {
    skyColor: 0xe8efff,
    groundColor: 0x302a31,
    intensity: 0.58,
  },
  directional: [
    {
      role: "key",
      color: 0xffe8c8,
      intensity: 2.25,
      position: [6, 8, 7] as const,
    },
    {
      role: "fill",
      color: 0xdce7f7,
      intensity: 0.72,
      position: [-7, 3, 5] as const,
    },
    {
      role: "rim",
      color: 0xfff1df,
      intensity: 1.15,
      position: [-4, 6, -7] as const,
    },
  ],
} as const;
