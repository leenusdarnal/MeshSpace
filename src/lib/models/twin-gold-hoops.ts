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

  // All twelve decorative strands share one geometry and one material. An
  // InstancedMesh preserves their individual transforms while reducing twelve
  // draw calls to one, which is especially helpful on mobile GPUs.
  const wrapGeometry = new THREE.TorusGeometry(WRAP_RADIUS, WRAP_WIRE_RADIUS, 32, 128);
  const wrapInstances = new THREE.InstancedMesh(
    wrapGeometry,
    wrapMaterial,
    WRAP_STATIONS.length * WRAP_OFFSETS.length
  );
  wrapInstances.name = 'Triple wrap strands · 12 instances';
  wrapInstances.castShadow = true;
  wrapInstances.receiveShadow = true;
  wrapInstances.instanceMatrix.setUsage(THREE.StaticDrawUsage);

  const radial = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const centre = new THREE.Vector3();
  const ringNormal = new THREE.Vector3(0, 0, 1);
  const transform = new THREE.Object3D();
  const strandNames: string[] = [];
  let instanceIndex = 0;

  WRAP_STATIONS.forEach((station, stationIndex) => {
    WRAP_OFFSETS.forEach((offset, wrapIndex) => {
      const angle = station + offset;
      radial.set(Math.cos(angle), Math.sin(angle), 0);
      tangent.set(-Math.sin(angle), Math.cos(angle), 0);
      centre.copy(radial).multiplyScalar(HOOP_MAJOR_RADIUS);

      transform.position.copy(centre);
      transform.quaternion.setFromUnitVectors(ringNormal, tangent);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      wrapInstances.setMatrixAt(instanceIndex, transform.matrix);
      strandNames.push('Triple wrap ' + (stationIndex + 1) + ' · strand ' + (wrapIndex + 1));
      instanceIndex += 1;
    });
  });

  wrapInstances.userData.strandNames = strandNames;
  wrapInstances.instanceMatrix.needsUpdate = true;
  wrapInstances.computeBoundingSphere();
  hoop.add(wrapInstances);

  return hoop;
}

/**
 * Image-based single-bangle reconstruction. The loop is shown upright by the
 * viewer so the triple-coil clusters remain visible. Scale is illustrative;
 * the supplied images contain no physical dimensions.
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

/** Adds a hidden wireframe overlay for the single main bangle body. */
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
