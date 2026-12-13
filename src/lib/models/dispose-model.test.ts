import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { disposeModel } from "./import";

describe("model resource disposal", () => {
  it("disposes shared skeleton bone textures once", () => {
    const root = new THREE.Group();
    const skeleton = new THREE.Skeleton([new THREE.Bone()]);
    const boneTexture = new THREE.DataTexture();
    const previousBoneTexture = new THREE.DataTexture();
    skeleton.boneTexture = boneTexture;
    skeleton.previousBoneTexture = previousBoneTexture;

    const firstGeometry = new THREE.BufferGeometry();
    const secondGeometry = new THREE.BufferGeometry();
    const material = new THREE.MeshStandardMaterial();
    const firstMesh = new THREE.SkinnedMesh(firstGeometry, material);
    const secondMesh = new THREE.SkinnedMesh(secondGeometry, material);
    firstMesh.bind(skeleton);
    secondMesh.bind(skeleton);
    root.add(firstMesh, secondMesh);

    const disposals = [
      vi.spyOn(skeleton, "dispose"),
      vi.spyOn(boneTexture, "dispose"),
      vi.spyOn(previousBoneTexture, "dispose"),
      vi.spyOn(firstGeometry, "dispose"),
      vi.spyOn(secondGeometry, "dispose"),
      vi.spyOn(material, "dispose"),
    ];

    disposeModel(root);

    for (const disposal of disposals) {
      expect(disposal).toHaveBeenCalledTimes(1);
    }
    expect(skeleton.boneTexture).toBeNull();
    expect(skeleton.previousBoneTexture).toBeNull();
  });
});
