import * as THREE from 'three';

export const BANGLE_DIMENSIONS = {
  outerDiameter: 65,
  innerDiameter: 58,
  sectionDiameter: 3.5,
  centrelineDiameter: 61.5,
  majorRadius: 30.75,
  minorRadius: 1.75
} as const;

/**
 * Reconstructs the supplied bangle as an indexed toroidal mesh.
 * The supplied GLB has 24,576 vertices and 49,152 triangles; this
 * deterministic preview uses the same tessellation and nominal dimensions.
 * It is a reconstruction, not the original GLB binary or its exact normals.
 */
export function createBanglePreview(): THREE.Mesh {
  const majorSegments = 384;
  const minorSegments = 64;
  const { majorRadius, minorRadius } = BANGLE_DIMENSIONS;
  const positions = new Float32Array(majorSegments * minorSegments * 3);
  const indices = new Uint32Array(majorSegments * minorSegments * 6);

  for (let major = 0; major < majorSegments; major += 1) {
    const theta = (major / majorSegments) * Math.PI * 2;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    for (let minor = 0; minor < minorSegments; minor += 1) {
      const phi = (minor / minorSegments) * Math.PI * 2;
      const ringRadius = majorRadius + minorRadius * Math.cos(phi);
      const vertex = (major * minorSegments + minor) * 3;
      positions[vertex] = ringRadius * cosTheta;
      positions[vertex + 1] = ringRadius * sinTheta;
      positions[vertex + 2] = minorRadius * Math.sin(phi);

      const nextMajor = ((major + 1) % majorSegments) * minorSegments;
      const nextMinor = (minor + 1) % minorSegments;
      const current = major * minorSegments + minor;
      const next = nextMajor + minor;
      const nextNext = nextMajor + nextMinor;
      const currentNext = major * minorSegments + nextMinor;
      const face = (major * minorSegments + minor) * 6;
      indices[face] = current;
      indices[face + 1] = next;
      indices[face + 2] = nextNext;
      indices[face + 3] = current;
      indices[face + 4] = nextNext;
      indices[face + 5] = currentNext;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0xebc369,
    metalness: 1,
    roughness: 0.22
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Plain Gold Bangle · reconstructed GLB preview';
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}
