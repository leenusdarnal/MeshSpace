import * as THREE from 'three';

const HOOP_MAJOR_RADIUS = 28;
const HOOP_TUBE_RADIUS = 2.25;
const WRAP_RADIUS = HOOP_TUBE_RADIUS + 0.12;
const WRAP_WIRE_RADIUS = 0.28;
const WRAP_STATIONS = [Math.PI / 2, 0, -Math.PI / 2] as const;
const WRAP_OFFSETS = [-0.065, 0, 0.065] as const;

function createHoop(
  name: string,
  position: THREE.Vector3,
  tilt: number,
  bodyMaterial: THREE.MeshStandardMaterial,
  wrapMaterial: THREE.MeshStandardMaterial
): THREE.Group {
  const hoop = new THREE.Group();
  hoop.name = name;
  hoop.position.copy(position);
  hoop.rotation.set(Math.PI / 2, 0, tilt);

  const body = new THREE.Mesh(
    new THREE.TorusGeometry(HOOP_MAJOR_RADIUS, HOOP_TUBE_RADIUS, 28, 384),
    bodyMaterial
  );
  body.name = name + ' · polished gold hoop';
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
        new THREE.TorusGeometry(WRAP_RADIUS, WRAP_WIRE_RADIUS, 12, 48),
        wrapMaterial
      );
      wire.name = name + ' · wrap ' + (stationIndex + 1) + '.' + (wrapIndex + 1);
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
 * Creates an image-based visual reconstruction of a paired gold hoop design.
 * The reference contains two rounded circular hoops with three narrow raised
 * wire wraps at three points around each hoop. No physical dimensions were
 * supplied, so geometry dimensions are illustrative model units only.
 */
export function createTwinGoldHoopDesign(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Twin Gold Hoop Bangles · image-based reconstruction';

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9a33f,
    metalness: 1,
    roughness: 0.2
  });
  const wrapMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2ce79,
    metalness: 1,
    roughness: 0.16
  });

  // The hoops sit slightly offset in depth and width, matching the paired,
  // overlapping presentation in the reference photograph.
  const rear = createHoop(
    'Rear hoop',
    new THREE.Vector3(-7.5, -2.5, 0),
    -0.035,
    bodyMaterial,
    wrapMaterial
  );
  const front = createHoop(
    'Front hoop',
    new THREE.Vector3(7.5, 2.5, 0),
    0.035,
    bodyMaterial,
    wrapMaterial
  );

  group.add(rear, front);
  return group;
}

/** Adds a hidden, per-hoop wireframe overlay for technical inspection. */
export function createTwinGoldHoopWireframe(model: THREE.Group): THREE.Group {
  const wireframes = new THREE.Group();
  wireframes.name = 'Twin gold hoop wireframe overlays';
  model.updateMatrixWorld(true);
  const inverseModelMatrix = new THREE.Matrix4().copy(model.matrixWorld).invert();

  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.name.endsWith('polished gold hoop')) return;
    const geometry = new THREE.WireframeGeometry(object.geometry);
    const material = new THREE.LineBasicMaterial({
      color: '#25384a',
      transparent: true,
      opacity: 0.45,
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
