import type * as THREE from "three";

type ThreeRuntime = typeof import("three");

/**
 * Releases GPU resources owned by an object tree.
 * This small helper is safe to load with the viewer; it does not import the
 * model parsers, format validators or import worker.
 */
export function disposeThreeObject(
  object: THREE.Object3D,
  three: ThreeRuntime,
): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();

  object.traverse((child) => {
    if (
      child instanceof three.Mesh ||
      child instanceof three.Line ||
      child instanceof three.Points
    ) {
      geometries.add(child.geometry);
      const childMaterials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      childMaterials.forEach((material) => materials.add(material));
    }

    if (child instanceof three.SkinnedMesh) {
      // A Skeleton can be shared by multiple SkinnedMeshes. Dispose it once
      // after the entire object tree has been inspected.
      skeletons.add(child.skeleton);
    }
  });

  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof three.Texture) textures.add(value);
    }

    const uniforms = (material as THREE.ShaderMaterial).uniforms;
    if (uniforms) {
      for (const uniform of Object.values(uniforms)) {
        const value = uniform?.value;
        if (value instanceof three.Texture) textures.add(value);
      }
    }
  }

  for (const texture of textures) {
    const image = texture.image as { close?: () => void } | null;
    if (image && typeof image.close === "function") image.close();
    texture.dispose();
  }

  // Skeleton.dispose() releases both the active and previous bone textures.
  // It is required for skinned GLTF assets after Three.js has allocated GPU
  // skinning resources; material traversal does not discover these textures.
  skeletons.forEach((skeleton) => skeleton.dispose());

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
