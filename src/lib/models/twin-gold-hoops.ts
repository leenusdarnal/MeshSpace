import * as THREE from 'three';

const HOOP_MAJOR_RADIUS = 28;
const HOOP_TUBE_RADIUS = 2.15;
const WRAP_RADIUS = HOOP_TUBE_RADIUS + 0.12;
// Separate each coil enough to read as three individual gold ridges on a phone.
const WRAP_WIRE_RADIUS = 0.22;
const WRAP_STATIONS = [Math.PI / 2, Math.PI, -Math.PI / 2] as const;
const WRAP_OFFSETS = [-0.052, 0, 0.052] as const;

function createHoop(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  wrapMaterial: THREE.MeshPhysicalMaterial
): THREE.Group {
  const hoop = new THREE.Group();
  hoop.name = 'Single wrapped gold bangle';
  hoop.rotation.x = Math.PI / 2;

  const body = new THREE.Mesh(
    new THREE.TorusGeometry(HOOP_MAJOR_RADIUS, HOOP_TUBE_RADIUS, 64, 768),
    bodyMaterial
  );
  body.name = 'Polished gold bangle body';
  body.castShadow = true;
  body.receiveShadow = true;
  hoop.add(body);

  const normal = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3();
  const centre = new THREE.Vector3();

  WRAP_STATIONS.forEach((station, stationIndex) => {
    WRAP_OFFSETS.forEach((offset, wrapIndex) => {
      const angle = station + offset;
      centre.set(
        HOOP_MAJOR_RADIUS * Math.cos(angle),
        HOOP_MAJOR_RADIUS * Math.sin(angle),
        0
      );
      tangent.set(-Math.sin(angle), Math.cos(angle), 0).normalize();

      const wire = new THREE.Mesh(
        new THREE.TorusGeometry(WRAP_RADIUS, WRAP_WIRE_RADIUS, 24, 96),
        wrapMaterial
      );
      wire.name = 'Triple wrap ' + (stationIndex + 1) + ' · strand ' + (wrapIndex + 1);
      wire.position.copy(centre);
      wire.quaternion.setFromUnitVectors(normal, tangent);
      wire.castShadow = true;
      wire.receiveShadow = true;
      hoop.add(wire);
    });
  });

  return hoop;
}

/**
 * Creates one image-based reconstruction of the gold bangle in the reference.
 * It has a rounded polished circular body and three clearly separated groups
 * of three raised wrap coils. The image supplies no scale, so dimensions are illustrative.
 */
export function createWrappedGoldBangle(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Single Wrapped Gold Bangle · image-based reconstruction';

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc58a2e,
    metalness: 1,
    roughness: 0.17,
    envMapIntensity: 1.8,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12
  });
  const wrapMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xe0a83f,
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 2.2,
    clearcoat: 1,
    clearcoatRoughness: 0.06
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
