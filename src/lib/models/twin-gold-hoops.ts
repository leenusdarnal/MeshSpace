import * as THREE from 'three';

const HOOP_MAJOR_RADIUS = 28;
const HOOP_TUBE_RADIUS = 2.3;
const WRAP_WIRE_RADIUS = 0.82;
const WRAP_STRAND_GAP = 0.08;
const WRAP_CENTRE_PITCH = WRAP_WIRE_RADIUS * 2 + WRAP_STRAND_GAP;
// Keep neighbouring strands just a hairline apart along the hoop surface.
const WRAP_ANGLE_OFFSET = 2 * Math.asin(WRAP_CENTRE_PITCH / (2 * HOOP_MAJOR_RADIUS));
const WRAP_OFFSETS = [-WRAP_ANGLE_OFFSET, 0, WRAP_ANGLE_OFFSET] as const;
// Embed the thicker wires very slightly into the hoop so they sit flush against it.
const WRAP_RADIUS = HOOP_TUBE_RADIUS + WRAP_WIRE_RADIUS - 0.06;
const WRAP_STATIONS = [Math.PI / 2, 0, -Math.PI / 2, Math.PI] as const;

function createHoop(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  wrapMaterial: THREE.MeshPhysicalMaterial
): THREE.Group {
  const hoop = new THREE.Group();
  hoop.name = 'Single wrapped gold bangle';

  const body = new THREE.Mesh(
    new THREE.TorusGeometry(HOOP_MAJOR_RADIUS, HOOP_TUBE_RADIUS, 64, 768),
    bodyMaterial
  );
  body.name = 'Polished gold bangle body';
  body.castShadow = true;
  body.receiveShadow = true;
  hoop.add(body);

  const radial = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const ringNormal = new THREE.Vector3(0, 0, 1);

  WRAP_STATIONS.forEach((station, stationIndex) => {
    WRAP_OFFSETS.forEach((offset, wrapIndex) => {
      const angle = station + offset;
      radial.set(Math.cos(angle), Math.sin(angle), 0);
      tangent.set(-Math.sin(angle), Math.cos(angle), 0);
      centre.copy(radial).multiplyScalar(HOOP_MAJOR_RADIUS);

      // A closed wire torus wraps the complete cross-section of the bangle.
      // The wider wire diameter and calculated spacing leave a hairline gap
      // between adjacent strands while keeping all three coils distinct.
      const wire = new THREE.Mesh(
        new THREE.TorusGeometry(WRAP_RADIUS, WRAP_WIRE_RADIUS, 32, 128),
        wrapMaterial
      );
      wire.name = 'Triple wrap ' + (stationIndex + 1) + ' · strand ' + (wrapIndex + 1);
      wire.position.copy(centre);
      wire.quaternion.setFromUnitVectors(ringNormal, tangent);
      wire.castShadow = true;
      wire.receiveShadow = true;
      hoop.add(wire);
    });
  });

  return hoop;
}

/**
 * Image-based single-bangle reconstruction. The loop is shown upright by the
 * viewer so the triple-coil clusters remain visible in the reference pose.
 * Scale is illustrative; the supplied images contain no physical dimensions.
 */
export function createWrappedGoldBangle(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Single Wrapped Gold Bangle · image-based reconstruction';

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc58a2e,
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1
  });
  const wrapMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xe9b64f,
    metalness: 1,
    roughness: 0.1,
    envMapIntensity: 2.4,
    clearcoat: 1,
    clearcoatRoughness: 0.045
  });

  group.add(createHoop(bodyMaterial, wrapMaterial));
  return group;
}

/** Adds a hidden wireframe overlay for the single bangle body. */
export function createWrappedGoldBangleWireframe(model: THREE.Group): THREE.Group {
  const wireframes = new THREE.Group();
  wireframes.name = 'Wrapped gold bangle wireframe overlay';
  model.updateMatrixWorld(true);
  const inverseModelMatrix = new THREE.Matrix4().copy(model.matrixWorld).invert();

  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object.name !== 'Polished gold bangle body') return;
    const geometry = new THREE.WireframeGeometry(object.geometry);
    const material = new THREE.LineBasicMaterial({
      color: '#25384a',
      transparent: true,
      opacity: 0.4,
      depthTest: true
    });
    const lines = new THREE.LineSegments(geometry, material);
    lines.name = object.name + ' · wireframe';
    const localMatrix = inverseModelMatrix.clone().multiply(object.matrixWorld);
    localMatrix.decompose(lines.position, lines.quaternion, lines.scale);
    wireframes.add(lines);
  });

  wireframes.visible = false;
  model.add(wireframes);
  return wireframes;
}
