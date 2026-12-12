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


function createDimensionLines(
  points: number[],
  color: THREE.ColorRepresentation
): THREE.LineSegments {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
    depthTest: false
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.renderOrder = 10;
  return lines;
}

/** CAD dimension guides are expressed in millimetres in the bangle's local frame. */
export function createBangleCadAnnotations(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Bangle CAD dimensions';
  // Keep annotation coordinates aligned with the preview mesh's local XY ring plane.
  group.rotation.x = Math.PI / 2;

  const outer: number[] = [];
  const inner: number[] = [];
  const section: number[] = [];
  const segment = (target: number[], a: THREE.Vector3, b: THREE.Vector3) => {
    target.push(a.x, a.y, a.z, b.x, b.y, b.z);
  };

  // Outer diameter: dimension line offset beyond the lower tangent.
  segment(outer, new THREE.Vector3(-32.5, 2.3, -37.5), new THREE.Vector3(32.5, 2.3, -37.5));
  for (const x of [-32.5, 32.5]) {
    segment(outer, new THREE.Vector3(x, 2.3, -32.5), new THREE.Vector3(x, 2.3, -37.5));
    segment(outer, new THREE.Vector3(x - 0.9, 2.3, -36.6), new THREE.Vector3(x + 0.9, 2.3, -38.4));
  }

  // Inner diameter: dimension line across the clear opening.
  segment(inner, new THREE.Vector3(-29, 2.45, 0), new THREE.Vector3(29, 2.45, 0));
  for (const x of [-29, 29]) {
    segment(inner, new THREE.Vector3(x, 2.45, -1), new THREE.Vector3(x, 2.45, 1));
  }

  // Section diameter: vertical callout at the right-hand section tangent.
  segment(section, new THREE.Vector3(35.2, -1.75, 0), new THREE.Vector3(35.2, 1.75, 0));
  for (const y of [-1.75, 1.75]) {
    segment(section, new THREE.Vector3(32.5, y, 0), new THREE.Vector3(35.2, y, 0));
    segment(section, new THREE.Vector3(34.3, y - 0.45, 0), new THREE.Vector3(36.1, y + 0.45, 0));
  }

  group.add(createDimensionLines(outer, '#a9c7ff'));
  group.add(createDimensionLines(inner, '#8de2c0'));
  group.add(createDimensionLines(section, '#f0cb78'));
  group.visible = false;
  return group;
}

/** Adds a low-contrast triangle wireframe overlay for technical inspection. */
export function createBangleWireframe(mesh: THREE.Mesh): THREE.LineSegments {
  const geometry = new THREE.WireframeGeometry(mesh.geometry);
  const material = new THREE.LineBasicMaterial({
    color: '#25384a',
    transparent: true,
    opacity: 0.52,
    depthTest: true
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'CAD mesh wireframe';
  lines.renderOrder = 2;
  lines.visible = false;
  mesh.add(lines);
  return lines;
}
