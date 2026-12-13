import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { disposeModel } from './import';

describe('model resource disposal', () => {
  it(
    'releases active and previous bone textures once when a skeleton is shared',
    () => {
      const root = new THREE.Group();
      const bone = new THREE.Bone();
      const skeleton = new THREE.Skeleton([bone]);
      const boneTexture = new THREE.DataTexture(
        new Float32Array(4),
        1,
        1,
        THREE.RGBAFormat,
        THREE.FloatType
      );
      const previousBoneTexture = new THREE.DataTexture(
        new Float32Array(4),
        1,
        1,
        THREE.RGBAFormat,
        THREE.FloatType
      );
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

      const disposeSkeleton = vi.spyOn(skeleton, 'dispose');
      const disposeBoneTexture = vi.spyOn(boneTexture, 'dispose');
      const disposePreviousBoneTexture = vi.spyOn(
        previousBoneTexture,
        'dispose'
      );
      const disposeFirstGeometry = vi.spyOn(firstGeometry, 'dispose');
      const disposeSecondGeometry = vi.spyOn(secondGeometry, 'dispose');
      const disposeMaterial = vi.spyOn(material, 'dispose');

      disposeModel(root);

      expect(disposeSkeleton).toHaveBeenCalledTimes(1);
      expect(disposeBoneTexture).toHaveBeenCalledTimes(1);
      expect(disposePreviousBoneTexture).toHaveBeenCalledTimes(1);
      expect(skeleton.boneTexture).toBeNull();
      expect(skeleton.previousBoneTexture).toBeNull();
      expect(disposeFirstGeometry).toHaveBeenCalledTimes(1);
      expect(disposeSecondGeometry).toHaveBeenCalledTimes(1);
      expect(disposeMaterial).toHaveBeenCalledTimes(1);
    }
  );
});
