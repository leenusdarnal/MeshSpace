export function shouldPrecacheAsset(path: string): boolean {
  return (
    !path.endsWith(".nojekyll") &&
    path !== "models/wristwatch.glb" &&
    !path.endsWith("/models/wristwatch.glb")
  );
}
