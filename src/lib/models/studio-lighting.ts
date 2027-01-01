export const STUDIO_LIGHTING = {
  toneMappingExposure: 1,
  environmentIntensity: 0.68,
  environmentRotation: [0, 0, 0] as const,
  hemisphere: {
    skyColor: 0xe8efff,
    groundColor: 0x302a31,
    intensity: 0.5,
  },
  directional: [
    {
      role: "key",
      color: 0xffe8c8,
      intensity: 1.9,
      position: [-5, 6, 8] as const,
      target: [0, 0, -20] as const,
    },
    {
      role: "fill",
      color: 0xdce7f7,
      intensity: 0.65,
      position: [6, 1, 5] as const,
      target: [0, 0, -20] as const,
    },
    {
      role: "rim",
      color: 0xfff1df,
      intensity: 0.9,
      position: [-2, 7, -36] as const,
      target: [0, 0, -20] as const,
    },
  ],
} as const;
