<script lang="ts">
  import { onMount } from 'svelte';
  import { asset } from '$app/paths';
  import type { AssetPath } from '$app/types';
  import OfflineStatus from '../lib/components/OfflineStatus.svelte';
  import type * as THREE from 'three';
  import type { OrbitControls as OrbitControlsType } from 'three/addons/controls/OrbitControls.js';
  import type { ModelStats } from '../lib/models/inspect';
  import type { ImportProgress } from '../lib/models/import';
  import { createModelLibrary, type ModelSummary } from '../lib/models/library';
  import { loadPresetCatalog, type PresetModel } from '../lib/models/presets';
  import {
    getPresetBytes,
    isPresetSavedOffline,
    prunePresetCache,
    removePresetOffline,
    savePresetOffline
  } from '../lib/models/preset-cache';
  import { calculateAngleDegrees, formatMeasuredDistance, type MeasurementUnit } from '../lib/models/measurement';
  import { getDefaultCameraPosition, getGroundGridY } from '../lib/models/viewer-layout';

  let viewport: HTMLDivElement;
  let fileInput: HTMLInputElement;
  let renderer: THREE.WebGLRenderer | undefined;
  let floorGrid: THREE.GridHelper | undefined;
  let threeRuntime: typeof import('three') | undefined;
  let scene: THREE.Scene;
  let camera: THREE.OrthographicCamera;
  let controls: OrbitControlsType;
  let loadModelFileFn: typeof import('../lib/models/import').loadModelFile | undefined;
  let disposeModelFn: typeof import('../lib/models/import').disposeModel | undefined;
  let inspectModelFn: typeof import('../lib/models/inspect').inspectModel | undefined;
  let activeObject: THREE.Object3D | undefined;
  let cadAnnotations: THREE.Group | undefined;
  let bangleWireframe: THREE.Object3D | undefined;
  let createBanglePreviewFn: (() => THREE.Mesh) | undefined;
  let createBangleWireframeFn: ((mesh: THREE.Mesh) => THREE.LineSegments) | undefined;
  let createCadAnnotationsFn: (() => THREE.Group) | undefined;
  let createWrappedBangleFn: (() => THREE.Group) | undefined;
  let createWrappedBangleWireframeFn: ((model: THREE.Group) => THREE.Group) | undefined;
  let environmentTexture: THREE.Texture | undefined;
  let raycaster: THREE.Raycaster;
  let sectionPlane: THREE.Plane | undefined;
  let sectionPlaneHelper: THREE.PlaneHelper | undefined;
  let measurementGroup: THREE.Group | undefined;
  let measurementPoints: THREE.Vector3[] = [];
  let sectionMaterialState = new Map<THREE.Material, THREE.Plane[] | null>();
  let measurePointerDown: { x: number; y: number; id: number } | null = null;
  let measureMode = $state(false);
  let measurePrompt = $state('Enable Measure, then tap two points on the model.');
  let measurementResult = $state<string | null>(null);
  let measurementType = $state<'distance' | 'angle'>('distance');
  let measurementUnit = $state<MeasurementUnit>('mm');
  let sectionEnabled = $state(false);
  let sectionAxis = $state<'x' | 'y' | 'z'>('x');
  let sectionOffset = $state(0);
  let sectionMin = $state(-32.5);
  let sectionMax = $state(32.5);
  let mobileToolsExpanded = $state(true);
  let viewPreset = $state<'iso' | 'top' | 'front' | 'right'>('iso');
  let technicalView = $state(false);
  let hasCadTools = $state(true);
  let rotationEnabled = $state(true);
  let cameraHalfHeight = 43;
  let rotationBeforeMeasure = false;
  let selectedDesign = $state<'sample' | 'plain-bangle' | 'wrapped-gold-bangle' | 'custom'>('sample');
  let selectedName = $state('Sample model');
  let fileName = $state('');
  let isDragging = $state(false);
  let error = $state('');
  let isReady = $state(false);
  let isImporting = $state(false);
  let importStatus = $state('');
  let activeImportController: AbortController | undefined;
  let importSequence = 0;
  let workspaceDestroyed = false;
  let modelStats = $state<ModelStats | null>(null);
  let modelParts = $state<Array<{ id: number; name: string; visible: boolean }>>([]);
  let modelPartObjects = new Map<number, THREE.Mesh>();
  let partSearch = $state('');
  let modelDimensionNote = $state('The first bangle is reconstructed from the supplied GLB dimensions and mesh density; the original GLB file is not embedded in this deployment.');
  let dimensionAxisLabels = $state(['Outer X · mm', 'Section · mm', 'Outer Z · mm']);
  let modelLibrary: ReturnType<typeof createModelLibrary> | undefined;
  let savedModels = $state<ModelSummary[]>([]);
  let presets = $state<PresetModel[]>([]);
  let presetLoading = $state(true);
  let presetError = $state('');
  let presetSearch = $state('');
  let activePreset = $state<PresetModel | null>(null);
  let presetFetchController: AbortController | undefined;
  let presetLoadSequence = 0;
  let offlinePresetIds = $state<string[]>([]);
  let presetCacheBusyId = $state<string | null>(null);
  let presetCacheBusyAction = $state<'save' | 'remove' | null>(null);
  let storageAvailable = $state(true);
  let notice = $state('');
  let fullscreenMode = $state<'native' | 'expanded' | null>(null);

  onMount(() => {
    void refreshLibrary();
    void refreshPresets();
    let destroyed = false;
    function handleFullscreenChange() {
      if (document.fullscreenElement === viewport) {
        fullscreenMode = 'native';
      } else if (fullscreenMode === 'native') {
        fullscreenMode = null;
      }
    }
    function handleFullscreenKeydown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      if (fullscreenMode === 'expanded') {
        fullscreenMode = null;
        return;
      }
      if (fullscreenMode === 'native' && document.fullscreenElement === viewport) {
        event.preventDefault();
        void document.exitFullscreen().catch(() => {
          fullscreenMode = null;
        });
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleFullscreenKeydown);
    let teardown: (() => void) | undefined;

    async function initializeViewer() {
      try {
        const [three, controlsModule, importModule, inspectorModule, bangleModule, twinHoopModule, environmentModule] = await Promise.all([
          import('three'),
          import('three/addons/controls/OrbitControls.js'),
          import('../lib/models/import'),
          import('../lib/models/inspect'),
          import('../lib/models/bangle'),
          import('../lib/models/twin-gold-hoops'),
          import('three/addons/environments/RoomEnvironment.js')
        ]);
        if (destroyed) return;

        threeRuntime = three;
        loadModelFileFn = importModule.loadModelFile;
        disposeModelFn = importModule.disposeModel;
        inspectModelFn = inspectorModule.inspectModel;
        createBanglePreviewFn = bangleModule.createBanglePreview;
        createBangleWireframeFn = bangleModule.createBangleWireframe;
        createCadAnnotationsFn = bangleModule.createBangleCadAnnotations;
        createWrappedBangleFn = twinHoopModule.createWrappedGoldBangle;
        createWrappedBangleWireframeFn = twinHoopModule.createWrappedGoldBangleWireframe;

        scene = new three.Scene();
        scene.background = new three.Color('#17181d');
        camera = new three.OrthographicCamera(-48, 48, 48, -48, 0.1, 1000);
        camera.position.set(82, 62, 92);
        renderer = new three.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
        renderer.localClippingEnabled = true;
        renderer.setSize(viewport.clientWidth, viewport.clientHeight);
        renderer.outputColorSpace = three.SRGBColorSpace;
        renderer.toneMapping = three.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.28;
        viewport.appendChild(renderer.domElement);

        const room = new environmentModule.RoomEnvironment();
        const environmentGenerator = new three.PMREMGenerator(renderer);
        environmentTexture = environmentGenerator.fromScene(room).texture;
        scene.environment = environmentTexture;
        room.dispose();
        environmentGenerator.dispose();

        controls = new controlsModule.OrbitControls(camera, renderer.domElement);
        renderer.domElement.setAttribute('aria-label', 'Interactive 3D model viewport. Drag to orbit, pinch or scroll to zoom, and use arrow keys to pan.');
        renderer.domElement.setAttribute('tabindex', '0');
        renderer.domElement.addEventListener('pointerdown', handleMeasurePointerDown);
        renderer.domElement.addEventListener('pointerup', handleMeasurePointerUp);
        renderer.domElement.addEventListener('pointercancel', handleMeasurePointerCancel);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.minZoom = 0.45;
        controls.maxZoom = 8;
        controls.autoRotate = true;
        raycaster = new three.Raycaster();
        sectionPlane = new three.Plane(new three.Vector3(1, 0, 0), 0);
        controls.autoRotateSpeed = 0.8;

        // Studio-style lighting: broad ambient fill plus warm key and cool rim
        // sources create long metallic reflections without flattening the gold.
        scene.add(new three.HemisphereLight(0xfff1d5, 0x39303a, 1.45));
        scene.environmentIntensity = 1.35;
        const key = new three.DirectionalLight(0xffedc7, 4.8);
        key.position.set(5, 8, 6);
        scene.add(key);
        const fill = new three.DirectionalLight(0xffdca0, 2.35);
        fill.position.set(-6, 2, 4);
        scene.add(fill);
        const rim = new three.DirectionalLight(0xffffff, 4.2);
        rim.position.set(-3, 5, -7);
        scene.add(rim);
        const topStrip = new three.DirectionalLight(0xfff5df, 2.8);
        topStrip.position.set(1, 9, -1);
        scene.add(topStrip);
        const frontSoftbox = new three.DirectionalLight(0xffffff, 1.5);
        frontSoftbox.position.set(0, -2, 8);
        scene.add(frontSoftbox);
        floorGrid = new three.GridHelper(180, 36, 0x42404b, 0x292830);
        scene.add(floorGrid);

        selectSampleModel();

        const resize = () => {
          if (!renderer) return;
          const width = viewport.clientWidth;
          const height = viewport.clientHeight;
          updateCameraFrustum(width, height);
          renderer.setSize(width, height);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(viewport);

        const timer = new three.Timer();
        timer.connect(document);
        renderer.setAnimationLoop((timestamp) => {
          timer.update(timestamp);
          controls.update(timer.getDelta());
          renderer?.render(scene, camera);
        });
        isReady = true;

        teardown = () => {
          renderer?.setAnimationLoop(null);
          timer.dispose();
          observer.disconnect();
          renderer?.domElement.removeEventListener('pointerdown', handleMeasurePointerDown);
          renderer?.domElement.removeEventListener('pointerup', handleMeasurePointerUp);
          renderer?.domElement.removeEventListener('pointercancel', handleMeasurePointerCancel);
          clearMeasurement();
          setSectionEnabled(false);
          controls.dispose();
          renderer?.dispose();
          renderer?.domElement.remove();
          if (activeObject) {
            scene.remove(activeObject);
            disposeModelFn?.(activeObject);
            activeObject = undefined;
          }
          if (cadAnnotations) {
            scene.remove(cadAnnotations);
            disposeModelFn?.(cadAnnotations);
            cadAnnotations = undefined;
          }
          environmentTexture?.dispose();
          environmentTexture = undefined;
        };
      } catch (cause) {
        if (!destroyed) {
          error = cause instanceof Error
            ? `The 3D viewer could not start: ${cause.message}`
            : 'The 3D viewer could not start in this browser.';
        }
      }
    }

    void initializeViewer();
    return () => {
      destroyed = true;
      workspaceDestroyed = true;
      activeImportController?.abort();
      presetFetchController?.abort();
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleFullscreenKeydown);
      if (document.fullscreenElement === viewport) {
        void document.exitFullscreen().catch(() => undefined);
      }
      fullscreenMode = null;
      teardown?.();
    };
  });

  async function toggleFullscreen() {
    if (!viewport) return;

    if (fullscreenMode === 'native') {
      if (document.fullscreenElement === viewport) {
        try {
          await document.exitFullscreen();
        } catch {
          notice = 'Use the browser Escape key to leave full screen.';
        }
      } else {
        fullscreenMode = null;
      }
      return;
    }

    if (fullscreenMode === 'expanded') {
      fullscreenMode = null;
      return;
    }

    if (typeof viewport.requestFullscreen === 'function') {
      try {
        await viewport.requestFullscreen();
        fullscreenMode = 'native';
        return;
      } catch {
        // Some browsers and installed web apps do not allow element fullscreen.
        // Keep the viewer usable with the fixed-position immersive fallback.
      }
    }

    fullscreenMode = 'expanded';
  }

  function updateCameraFrustum(width = viewport.clientWidth, height = viewport.clientHeight) {
    const aspect = Math.max(width, 1) / Math.max(height, 1);
    const halfHeight = cameraHalfHeight;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  function frameObject(object: THREE.Object3D) {
    if (!threeRuntime) return;
    const box = new threeRuntime.Box3().setFromObject(object);
    const size = box.getSize(new threeRuntime.Vector3());
    const center = box.getCenter(new threeRuntime.Vector3());
    object.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const halfHeight = maxDim * 0.78;
    cameraHalfHeight = halfHeight;
    const aspect = Math.max(viewport.clientWidth, 1) / Math.max(viewport.clientHeight, 1);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    controls.minZoom = 0.45;
    controls.maxZoom = 8;
    camera.zoom = 1;
    camera.near = 0.1;
    camera.far = maxDim * 20;
    camera.up.set(0, 1, 0);
    // Keep the grid just below the model, with clearance scaled to its size.
    const groundedBounds = new threeRuntime.Box3().setFromObject(object);
    if (floorGrid) floorGrid.position.y = getGroundGridY(groundedBounds.min.y, maxDim);

    // Keep the circular face dominant while revealing a little tube depth.
    const cameraPosition = getDefaultCameraPosition(maxDim);
    camera.position.set(cameraPosition.x, cameraPosition.y, cameraPosition.z);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    controls.target.set(0, 0, 0);
    // Keep the presentation still by default; users can enable auto-rotation.
    controls.autoRotate = false;
    rotationEnabled = false;
    controls.update();
    controls.saveState();
    viewPreset = 'iso';
  }

  function setCameraView(view: 'iso' | 'top' | 'front' | 'right') {
    if (!activeObject || !threeRuntime) return;
    const bounds = new threeRuntime.Box3().setFromObject(activeObject);
    const extent = bounds.getSize(new threeRuntime.Vector3());
    const distance = Math.max(extent.x, extent.y, extent.z, 65) * 3.5;
    camera.up.set(0, 1, 0);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    if (view === 'top') {
      camera.position.set(0, distance, 0.001);
      camera.up.set(0, 0, -1);
    } else if (view === 'front') {
      camera.position.set(0, 0, distance);
      camera.up.set(0, 1, 0);
    } else if (view === 'right') {
      camera.position.set(distance, 0, 0);
      camera.up.set(0, 1, 0);
    } else {
      const cameraPosition = getDefaultCameraPosition(Math.max(extent.x, extent.y, extent.z, 0.001));
      camera.position.set(cameraPosition.x, cameraPosition.y, cameraPosition.z);
      camera.up.set(0, 1, 0);
    }
    controls.target.set(0, 0, 0);
    // Changing the view preset should not unexpectedly start model rotation.
    controls.autoRotate = false;
    rotationEnabled = false;
    controls.update();
    viewPreset = view;
  }

  function selectSampleModel() {
    if (!threeRuntime || !inspectModelFn || !controls) return;

    clearMeasurement();
    setSectionEnabled(false);
    measureMode = false;
    controls.enabled = true;
    if (activeObject) {
      scene.remove(activeObject);
      disposeModelFn?.(activeObject);
    }
    if (cadAnnotations) {
      scene.remove(cadAnnotations);
      disposeModelFn?.(cadAnnotations);
    }

    const geometry = new threeRuntime.IcosahedronGeometry(22, 1);
    const material = new threeRuntime.MeshStandardMaterial({
      color: '#b6a4ff',
      metalness: 0.22,
      roughness: 0.38
    });
    const sample = new threeRuntime.Mesh(geometry, material);
    sample.name = 'Sample mesh';
    activeObject = sample;
    scene.add(sample);
    cadAnnotations = undefined;
    bangleWireframe = undefined;
    technicalView = false;
    hasCadTools = false;
    selectedDesign = 'sample';
    selectedName = 'Sample model';
    activePreset = null;
    fileName = '';
    error = '';
    notice = '';
    measurementUnit = 'source';
    modelDimensionNote = 'A lightweight sample mesh is provided to demonstrate navigation and inspection. Import a model or open a reviewed preset to explore your own geometry.';
    dimensionAxisLabels = ['X · model', 'Y · model', 'Z · model'];
    modelStats = inspectModelFn(sample);
    refreshModelParts(sample);
    frameObject(sample);
  }

  function selectStarterDesign(design: 'plain-bangle' | 'wrapped-gold-bangle') {
    if (
      !threeRuntime ||
      !inspectModelFn ||
      !createBanglePreviewFn ||
      !createWrappedBangleFn ||
      !controls
    ) return;

    clearMeasurement();
    setSectionEnabled(false);
    measureMode = false;
    controls.enabled = true;
    if (activeObject) {
      scene.remove(activeObject);
      disposeModelFn?.(activeObject);
      activeObject = undefined;
    }
    if (cadAnnotations) {
      scene.remove(cadAnnotations);
      disposeModelFn?.(cadAnnotations);
      cadAnnotations = undefined;
    }

    technicalView = false;
    hasCadTools = true;
    selectedDesign = design;
    activePreset = null;
    fileName = '';
    error = '';
    notice = '';

    let nextObject: THREE.Object3D;
    if (design === 'plain-bangle') {
      const bangle = createBanglePreviewFn();
      nextObject = bangle;
      bangleWireframe = createBangleWireframeFn?.(bangle);
      cadAnnotations = createCadAnnotationsFn?.();
      selectedName = 'Plain Gold Bangle';
      measurementUnit = 'mm';
      modelDimensionNote = 'Image-based reconstruction of the supplied bangle. The preview matches its nominal dimensions and inspected GLB mesh density; the original GLB binary is not embedded.';
      dimensionAxisLabels = ['Outer X · mm', 'Section · mm', 'Outer Z · mm'];
    } else {
      const wrappedBangle = createWrappedBangleFn();
      // Present the single hoop upright by default, like the jewellery reference.
      // Keep the ring geometry and four wrap stations in the same local frame.
      wrappedBangle.rotation.x = 0;
      nextObject = wrappedBangle;
      bangleWireframe = createWrappedBangleWireframeFn?.(wrappedBangle);
      selectedName = 'Wrapped Gold Bangle';
      measurementUnit = 'source';
      modelDimensionNote = 'Visual reconstruction from the reference photograph: one upright circular gold bangle with four clusters of three raised wrap strands. The model rests on the studio floor and opens in a steady near-front three-quarter view. No physical measurements were supplied, so dimensions are illustrative model units only.';
      dimensionAxisLabels = ['Outer X · model', 'Outer Y · model', 'Depth Z · model'];
    }

    activeObject = nextObject;
    scene.add(nextObject);
    if (cadAnnotations) scene.add(cadAnnotations);
    modelStats = inspectModelFn(nextObject);
    refreshModelParts(nextObject);
    frameObject(nextObject);
  }

  function refreshModelParts(object: THREE.Object3D) {
    if (!threeRuntime) return;
    modelPartObjects.clear();
    let nextId = 0;
    const parts: Array<{ id: number; name: string; visible: boolean }> = [];
    object.traverse((child) => {
      if (!(child instanceof threeRuntime!.Mesh)) return;
      const id = nextId++;
      modelPartObjects.set(id, child);
      parts.push({ id, name: child.name.trim() || 'Mesh ' + (id + 1), visible: child.visible });
    });
    modelParts = parts;
    partSearch = '';
  }

  function toggleModelPart(id: number) {
    const mesh = modelPartObjects.get(id);
    if (!mesh) return;
    mesh.visible = !mesh.visible;
    if (activeObject && threeRuntime && selectedDesign === 'wrapped-gold-bangle') {
      activeObject.traverse((child) => {
        if (child instanceof threeRuntime!.LineSegments && child.name === mesh.name + ' · wireframe') {
          child.visible = mesh.visible && technicalView;
        }
      });
    }
    modelParts = modelParts.map((part) =>
      part.id === id ? { ...part, visible: mesh.visible } : part
    );
  }

  function setAllModelPartsVisible(visible: boolean) {
    for (const mesh of modelPartObjects.values()) mesh.visible = visible;
    if (activeObject && threeRuntime && selectedDesign === 'wrapped-gold-bangle') {
      activeObject.traverse((child) => {
        if (child instanceof threeRuntime!.LineSegments && child.name.endsWith(' · wireframe')) {
          child.visible = visible && technicalView;
        }
      });
    }
    modelParts = modelParts.map((part) => ({ ...part, visible }));
  }

  function toggleTechnicalView() {
    if (measureMode) toggleMeasureMode();
    technicalView = !technicalView;
    if (cadAnnotations) cadAnnotations.visible = technicalView;
    if (bangleWireframe) bangleWireframe.visible = technicalView;
    if (selectedDesign === 'wrapped-gold-bangle' && activeObject && threeRuntime) {
      activeObject.traverse((child) => {
        if (!(child instanceof threeRuntime!.LineSegments) || !child.name.endsWith(' · wireframe')) return;
        const sourceName = child.name.slice(0, -' · wireframe'.length);
        const sourceMesh = modelParts.find((part) => part.name === sourceName);
        child.visible = technicalView && (sourceMesh?.visible ?? true);
      });
    }
  }

  function toggleMeasureMode() {
    measureMode = !measureMode;
    if (measureMode) mobileToolsExpanded = true;
    if (measureMode) {
      technicalView = false;
      if (cadAnnotations) cadAnnotations.visible = false;
      if (bangleWireframe) bangleWireframe.visible = false;
    }
    controls.enabled = !measureMode;
    if (measureMode) {
      rotationBeforeMeasure = controls.autoRotate;
      controls.autoRotate = false;
      rotationEnabled = false;
    } else {
      controls.autoRotate = rotationBeforeMeasure;
      rotationEnabled = rotationBeforeMeasure;
    }
    measurePointerDown = null;
    measurePrompt = measureMode
      ? measurementType === 'distance'
        ? 'Tap a point on the model to set the first endpoint.'
        : 'Tap point A to begin the three-point angle.'
      : 'Measurement mode paused. Your last measurement is kept.';
  }

  function handleMeasurePointerDown(event: PointerEvent) {
    if (!measureMode || !event.isPrimary || event.button !== 0) return;
    measurePointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function handleMeasurePointerUp(event: PointerEvent) {
    if (!measureMode || !measurePointerDown || measurePointerDown.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - measurePointerDown.x, event.clientY - measurePointerDown.y);
    measurePointerDown = null;
    if (moved <= 8) measureAt(event.clientX, event.clientY);
  }

  function handleMeasurePointerCancel() {
    measurePointerDown = null;
  }

  function measureAt(clientX: number, clientY: number) {
    if (!activeObject || !renderer || !threeRuntime) return;
    const bounds = renderer.domElement.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const pointer = new threeRuntime.Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1
    );
    const meshes: THREE.Mesh[] = [];
    activeObject.updateWorldMatrix(true, true);
    activeObject.traverse((child) => {
      if (child instanceof threeRuntime!.Mesh && child.visible) meshes.push(child);
    });
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(meshes, false).find((entry) =>
      !sectionEnabled || !sectionPlane || sectionPlane.distanceToPoint(entry.point) >= -0.0001
    );
    if (!hit) {
      measurePrompt = 'No surface hit. Tap directly on the visible model.';
      return;
    }

    const requiredPoints = measurementType === 'distance' ? 2 : 3;
    if (measurementPoints.length >= requiredPoints) clearMeasurement();
    const point = hit.point.clone();
    measurementPoints.push(point);
    measurementGroup ??= new threeRuntime.Group();
    if (!measurementGroup.parent) scene.add(measurementGroup);
    const markerRadius = Math.max(
      modelStats ? modelStats.width : 1,
      modelStats ? modelStats.height : 1,
      modelStats ? modelStats.depth : 1,
      1
    ) * 0.009;
    const markerColors = ['#a9c7ff', '#8de2c0', '#f0cb78'];
    const marker = new threeRuntime.Mesh(
      new threeRuntime.SphereGeometry(markerRadius, 16, 12),
      new threeRuntime.MeshBasicMaterial({
        color: markerColors[measurementPoints.length - 1],
        depthTest: false
      })
    );
    marker.position.copy(point);
    marker.renderOrder = 20;
    measurementGroup.add(marker);

    if (measurementPoints.length < requiredPoints) {
      measurementResult = null;
      if (measurementType === 'distance') {
        measurePrompt = 'First point set. Tap a second point on the model.';
      } else {
        measurePrompt = measurementPoints.length === 1
          ? 'Point A set. Tap the angle vertex (point B).'
          : 'Vertex B set. Tap the third point (point C).';
      }
      return;
    }

    if (measurementType === 'distance') {
      const [startPoint, endPoint] = measurementPoints;
      const line = new threeRuntime.Line(
        new threeRuntime.BufferGeometry().setFromPoints([startPoint, endPoint]),
        new threeRuntime.LineBasicMaterial({ color: '#f0cb78', depthTest: false })
      );
      line.renderOrder = 19;
      measurementGroup.add(line);
      measurementResult = formatMeasuredDistance(startPoint.distanceTo(endPoint), measurementUnit);
      measurePrompt = 'Straight-line distance between two picked surface points.';
    } else {
      const [pointA, vertex, pointC] = measurementPoints;
      const addArm = (from: THREE.Vector3, to: THREE.Vector3) => {
        const line = new threeRuntime!.Line(
          new threeRuntime!.BufferGeometry().setFromPoints([from, to]),
          new threeRuntime!.LineBasicMaterial({ color: '#f0cb78', depthTest: false })
        );
        line.renderOrder = 19;
        measurementGroup!.add(line);
      };
      addArm(vertex, pointA);
      addArm(vertex, pointC);
      try {
        const angle = calculateAngleDegrees(pointA, vertex, pointC);
        measurementResult = angle.toFixed(2) + '°';
        measurePrompt = 'Angle A–B–C at the second picked point (B).';
      } catch {
        measurementResult = null;
        measurePrompt = 'The angle needs three distinct points. Clear and choose different surface points.';
      }
    }
  }

  function setMeasurementType(type: 'distance' | 'angle') {
    if (measurementType === type) return;
    measurementType = type;
    clearMeasurement();
  }

  function setMeasurementUnit(unit: MeasurementUnit) {
    measurementUnit = unit;
    if (measurementType === 'distance' && measurementPoints.length === 2) {
      measurementResult = formatMeasuredDistance(measurementPoints[0].distanceTo(measurementPoints[1]), measurementUnit);
    }
  }

  function clearMeasurement() {
    if (measurementGroup) {
      scene?.remove(measurementGroup);
      disposeModelFn?.(measurementGroup);
      measurementGroup = undefined;
    }
    measurementPoints = [];
    measurementResult = null;
    measurePrompt = measureMode
      ? measurementType === 'distance'
        ? 'Tap a point on the model to set the first endpoint.'
        : 'Tap point A to begin the three-point angle.'
      : 'Enable Measure, then pick points on the model.';
  }

  function applySectionPlane() {
    if (!sectionPlane || !threeRuntime) return;
    const normal = new threeRuntime.Vector3(
      sectionAxis === 'x' ? 1 : 0,
      sectionAxis === 'y' ? 1 : 0,
      sectionAxis === 'z' ? 1 : 0
    );
    sectionPlane.normal.copy(normal);
    sectionPlane.constant = -sectionOffset;
    sectionPlaneHelper?.updateMatrixWorld(true);
  }

  function setSectionAxis(axis: 'x' | 'y' | 'z') {
    sectionAxis = axis;
    if (sectionEnabled && activeObject && threeRuntime) {
      const bounds = new threeRuntime.Box3().setFromObject(activeObject);
      const extent = bounds.getSize(new threeRuntime.Vector3());
      const axisExtent = axis === 'x' ? extent.x : axis === 'y' ? extent.y : extent.z;
      const half = Math.max(axisExtent / 2, 0.01);
      sectionMin = -half;
      sectionMax = half;
      sectionOffset = Math.min(Math.max(sectionOffset, -half), half);
    }
    applySectionPlane();
  }

  function setSectionOffset(value: number) {
    sectionOffset = value;
    applySectionPlane();
  }

  function setSectionEnabled(enabled: boolean) {
    if (!activeObject || !threeRuntime || !sectionPlane || !renderer) {
      sectionEnabled = false;
      return;
    }
    if (enabled === sectionEnabled) return;
    if (enabled) mobileToolsExpanded = true;
    if (enabled) {
      clearMeasurement();
      const bounds = new threeRuntime.Box3().setFromObject(activeObject);
      const extent = bounds.getSize(new threeRuntime.Vector3());
      const axisExtent = sectionAxis === 'x' ? extent.x : sectionAxis === 'y' ? extent.y : extent.z;
      const half = Math.max(axisExtent / 2, 0.01);
      sectionMin = -half;
      sectionMax = half;
      sectionOffset = 0;
      sectionMaterialState.clear();
      activeObject.traverse((child) => {
        if (
          !(child instanceof threeRuntime!.Mesh) &&
          !(child instanceof threeRuntime!.Line) &&
          !(child instanceof threeRuntime!.Points)
        ) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          if (sectionMaterialState.has(material)) continue;
          const original = material.clippingPlanes;
          sectionMaterialState.set(material, original ? [...original] : null);
          material.clippingPlanes = [...(original ?? []), sectionPlane!];
          material.needsUpdate = true;
        }
      });
      sectionPlaneHelper = new threeRuntime.PlaneHelper(
        sectionPlane,
        Math.max(extent.x, extent.y, extent.z) * 1.35,
        0x8abfff
      );
      sectionPlaneHelper.name = 'Section clipping plane helper';
      scene.add(sectionPlaneHelper);
      sectionEnabled = true;
      applySectionPlane();
    } else {
      for (const [material, original] of sectionMaterialState) {
        material.clippingPlanes = original;
        material.needsUpdate = true;
      }
      sectionMaterialState.clear();
      if (sectionPlaneHelper) {
        scene.remove(sectionPlaneHelper);
        disposeModelFn?.(sectionPlaneHelper);
        sectionPlaneHelper = undefined;
      }
      sectionEnabled = false;
    }
  }

  function captureViewport() {
    if (!renderer) return;
    try {
      renderer.render(scene, camera);
      const link = document.createElement('a');
      link.download = 'meshspace-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png';
      link.href = renderer.domElement.toDataURL('image/png');
      link.click();
      notice = 'Viewport snapshot saved as a PNG.';
    } catch (cause) {
      error = cause instanceof Error ? 'Could not capture the viewport: ' + cause.message : 'Could not capture the viewport.';
    }
  }

  async function refreshLibrary() {
    try {
      modelLibrary ??= createModelLibrary();
      savedModels = await modelLibrary.list();
      storageAvailable = true;
    } catch (cause) {
      storageAvailable = false;
      notice = cause instanceof Error ? cause.message : 'Local storage is unavailable in this browser.';
    }
  }

  async function loadFile(
    file: File,
    saveToLibrary = true,
    source: 'local' | 'library' | 'preset' = saveToLibrary ? 'local' : 'library',
    displayName = file.name,
    preset: PresetModel | null = null
  ) {
    if (workspaceDestroyed) return;
    presetLoadSequence += 1;
    presetFetchController?.abort();
    presetFetchController = undefined;
    error = '';
    notice = '';
    if (!isReady || !loadModelFileFn || !disposeModelFn || !inspectModelFn) {
      error = 'The 3D viewer is still preparing. Try importing again in a moment.';
      return;
    }

    activeImportController?.abort();
    const controller = new AbortController();
    activeImportController = controller;
    const importId = ++importSequence;
    isImporting = true;
    importStatus = 'Preparing import…';

    try {
      const object = await loadModelFileFn(file, {
        signal: controller.signal,
        onProgress: (progress: ImportProgress) => {
          if (!workspaceDestroyed && importId === importSequence) importStatus = progress.message;
        }
      });

      if (workspaceDestroyed || controller.signal.aborted || importId !== importSequence) {
        disposeModelFn(object);
        return;
      }

      const previousObject = activeObject;
      const previousParts = modelParts;
      const previousPartObjects = new Map(modelPartObjects);
      const previousPartSearch = partSearch;
      try {
        // Stage the new model before removing the previous one. A failure here
        // leaves the existing scene and its inspector state intact.
        scene.add(object);
        frameObject(object);
        const nextStats = inspectModelFn(object);
        refreshModelParts(object);
        activeObject = object;
        modelStats = nextStats;
      } catch (cause) {
        scene.remove(object);
        disposeModelFn(object);
        if (previousObject) frameObject(previousObject);
        modelParts = previousParts;
        modelPartObjects.clear();
        for (const [id, mesh] of previousPartObjects) modelPartObjects.set(id, mesh);
        partSearch = previousPartSearch;
        throw cause;
      }

      if (previousObject) {
        scene.remove(previousObject);
        try {
          disposeModelFn(previousObject);
        } catch {
          notice = 'New model opened, but the previous model resources could not all be released.';
        }
      }

      clearMeasurement();
      setSectionEnabled(false);
      if (cadAnnotations) {
        scene.remove(cadAnnotations);
        disposeModelFn(cadAnnotations);
      }
      cadAnnotations = undefined;
      bangleWireframe = undefined;
      technicalView = false;
      hasCadTools = false;
      selectedDesign = 'custom';
      activePreset = preset;

      const format = file.name.split('.').pop()?.toLowerCase();
      if (format === 'glb' || format === 'gltf') {
        measurementUnit = 'mm';
        modelDimensionNote = 'glTF dimensions are converted from metres to millimetres. OBJ and STL files retain source units because those formats do not standardize units.';
        dimensionAxisLabels = ['X · mm', 'Y · mm', 'Z · mm'];
      } else {
        measurementUnit = 'source';
        modelDimensionNote = 'OBJ and STL do not standardize measurement units. Values are shown in the source model units.';
        dimensionAxisLabels = ['X · source', 'Y · source', 'Z · source'];
      }
      selectedName = displayName;
      fileName = displayName;

      if (saveToLibrary) {
        try {
          modelLibrary ??= createModelLibrary();
          await modelLibrary.save(file);
          if (workspaceDestroyed || importId !== importSequence) return;
          const nextSavedModels = await modelLibrary.list();
          if (workspaceDestroyed || importId !== importSequence) return;
          savedModels = nextSavedModels;
          storageAvailable = true;
          if (importId === importSequence) {
            notice = 'Saved to this device. Your model is not uploaded.';
          }
        } catch (cause) {
          if (!workspaceDestroyed && importId === importSequence) {
            notice = cause instanceof Error
              ? 'Model opened, but could not be saved locally: ' + cause.message
              : 'Model opened, but could not be saved in this browser.';
          }
        }
      } else if (!workspaceDestroyed && importId === importSequence) {
        notice = source === 'preset'
          ? 'Opened a curated public preset. It has not been copied into your private library.'
          : 'Opened from your device-local library.';
      }
    } catch (cause) {
      if (!workspaceDestroyed && importId === importSequence) {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) {
          notice = 'Import cancelled. Your previous model was kept.';
        } else {
          error = cause instanceof Error ? cause.message : 'The model could not be loaded.';
        }
      }
    } finally {
      if (!workspaceDestroyed && importId === importSequence) {
        isImporting = false;
        importStatus = '';
        activeImportController = undefined;
      }
    }
  }

  async function refreshPresets() {
    presetLoading = true;
    presetError = '';
    try {
      const nextPresets = await loadPresetCatalog(fetch, (path) => asset(path as AssetPath));
      if (!workspaceDestroyed) {
        presets = nextPresets;
        await refreshOfflinePresetStates(nextPresets);
      }
    } catch (cause) {
      if (!workspaceDestroyed) {
        presetError = cause instanceof Error ? cause.message : 'The curated preset catalog could not be loaded.';
      }
    } finally {
      if (!workspaceDestroyed) presetLoading = false;
    }
  }

  async function loadPreset(preset: PresetModel) {
    if (!isReady || !loadModelFileFn) {
      error = 'The 3D viewer is still preparing. Try opening this preset again in a moment.';
      return;
    }

    activeImportController?.abort();
    activeImportController = undefined;
    presetFetchController?.abort();
    const controller = new AbortController();
    presetFetchController = controller;
    const requestId = ++presetLoadSequence;
    importSequence += 1;
    isImporting = true;
    importStatus = 'Downloading curated preset…';
    error = '';
    notice = '';

    try {
      const result = await getPresetBytes(preset, { signal: controller.signal });
      const bytes = result.bytes;
      if (controller.signal.aborted || workspaceDestroyed || requestId !== presetLoadSequence) return;

      const file = new File([bytes], `${preset.id}.glb`, { type: 'model/gltf-binary' });
      presetFetchController = undefined;
      isImporting = false;
      importStatus = '';
      await loadFile(file, false, 'preset', preset.name, preset);
      if (!workspaceDestroyed && result.source === 'offline') {
        notice = `Opened ${preset.name} from this device’s offline preset storage. It remains separate from My models.`;
      }
    } catch (cause) {
      if (!workspaceDestroyed && requestId === presetLoadSequence) {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) {
          notice = 'Preset download cancelled. Your current model was kept.';
        } else {
          error = cause instanceof Error ? cause.message : 'The curated preset could not be opened.';
        }
      }
    } finally {
      if (requestId === presetLoadSequence) {
        if (presetFetchController === controller) presetFetchController = undefined;
        isImporting = false;
        importStatus = '';
      }
    }
  }

  async function refreshOfflinePresetStates(items: PresetModel[] = presets) {
    try {
      await prunePresetCache(items);
    } catch {
      // Online preset viewing remains available even when Cache Storage is unavailable.
    }
    const states = await Promise.all(items.map(async (preset) => {
      try {
        return (await isPresetSavedOffline(preset)) ? preset.id : null;
      } catch {
        return null;
      }
    }));
    if (!workspaceDestroyed) offlinePresetIds = states.filter((id): id is string => id !== null);
  }

  async function savePresetForOffline(preset: PresetModel) {
    if (isImporting || presetCacheBusyId) return;
    const controller = new AbortController();
    presetFetchController?.abort();
    presetFetchController = controller;
    presetCacheBusyId = preset.id;
    presetCacheBusyAction = 'save';
    isImporting = true;
    importStatus = 'Saving this preset for offline viewing…';
    error = '';
    notice = '';

    try {
      await savePresetOffline(preset, { signal: controller.signal });
      if (workspaceDestroyed || controller.signal.aborted) return;
      offlinePresetIds = [...new Set([...offlinePresetIds, preset.id])];
      notice = `${preset.name} is saved for offline viewing on this device. Browser storage may still be cleared or evicted.`;
    } catch (cause) {
      if (!workspaceDestroyed) {
        if (controller.signal.aborted || (cause instanceof Error && cause.name === 'AbortError')) {
          notice = 'Offline save cancelled. No partial preset was stored.';
        } else {
          error = cause instanceof Error ? cause.message : 'Could not save this preset for offline viewing.';
        }
      }
    } finally {
      if (presetFetchController === controller) presetFetchController = undefined;
      if (!workspaceDestroyed) {
        presetCacheBusyId = null;
        presetCacheBusyAction = null;
        isImporting = false;
        importStatus = '';
      }
    }
  }

  async function removePresetFromOffline(preset: PresetModel) {
    if (isImporting || presetCacheBusyId) return;
    presetCacheBusyId = preset.id;
    presetCacheBusyAction = 'remove';
    error = '';
    notice = '';
    try {
      await removePresetOffline(preset);
      offlinePresetIds = offlinePresetIds.filter((id) => id !== preset.id);
      notice = `${preset.name} was removed from offline preset storage. Your private models were not changed.`;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not remove this offline preset.';
    } finally {
      presetCacheBusyId = null;
      presetCacheBusyAction = null;
    }
  }

  function cancelImport() {
    if (presetFetchController) {
      importStatus = 'Cancellation requested…';
      presetFetchController.abort();
      return;
    }
    if (!activeImportController) return;
    importStatus = 'Cancellation requested…';
    activeImportController.abort();
  }

  async function openSavedModel(id: string) {
    try {
      modelLibrary ??= createModelLibrary();
      const stored = await modelLibrary.get(id);
      if (!stored) {
        await refreshLibrary();
        notice = 'That saved model is no longer available in this browser.';
        return;
      }
      const file = new File([stored.data], stored.name, {
        type: stored.mimeType,
        lastModified: stored.lastModified
      });
      await loadFile(file, false);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not reopen the saved model.';
    }
  }

  async function removeSavedModel(id: string) {
    try {
      modelLibrary ??= createModelLibrary();
      await modelLibrary.remove(id);
      savedModels = await modelLibrary.list();
      notice = 'Removed from this device.';
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not remove the saved model.';
    }
  }

  function formatDimension(value: number) {
    return Number(value.toFixed(3)).toString();
  }

  function formatCount(value: number) {
    return new Intl.NumberFormat().format(value);
  }

  function formatBytes(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function resetView() {
    if (!activeObject) return;
    frameObject(activeObject);
  }
  function toggleRotation() {
    rotationEnabled = !rotationEnabled;
    controls.autoRotate = rotationEnabled;
  }
  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
    const file = event.dataTransfer?.files[0];
    if (file) void loadFile(file);
  }
</script>

<svelte:head>
  <title>MeshSpace — 3D model workspace</title>
</svelte:head>

<div class="min-h-screen w-full min-w-0 overflow-x-clip bg-[#101114] text-[#f2f1ed]">
  <header class="flex h-[68px] items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
    <a href="#home" class="flex items-center gap-3 no-underline text-inherit" aria-label="MeshSpace home">
      <span class="grid size-9 place-items-center rounded-xl bg-[#b6a4ff] text-[#17151f]"><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3.5 7.2 8.5 5 8.5-5M12 12v10"/></svg></span>
      <span class="text-[17px] font-semibold tracking-[-0.04em]">meshspace</span>
      <span class="hidden rounded-full border border-white/10 px-2 py-1 text-[10px] font-medium uppercase tracking-[.14em] text-[#aaa6b7] sm:inline">Studio</span>
    </a>
    <div class="flex items-center gap-2">
      <OfflineStatus />
      <button onclick={() => fileInput.click()} disabled={!isReady} class="rounded-full bg-[#c0b1ff] px-4 py-2.5 text-xs font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff] active:scale-[.98]">＋ <span class="hidden sm:inline">Import model</span><span class="sm:hidden">Import</span></button>
    </div>
  </header>

  <main id="home" class="mx-auto w-full min-w-0 max-w-[1440px] px-4 pb-8 pt-6 sm:px-8 sm:pt-9">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#a99bdf]">3D workspace / Model viewer</p>
        <h1 class="text-2xl font-semibold tracking-[-.055em] sm:text-[32px]">{selectedName}</h1>
        <p class="mt-2 max-w-xl text-sm leading-6 text-[#92909b]">Inspect your model in an interactive 3D workspace. Orbit, measure, explore clipped views and export snapshots, or import another model whenever you’re ready.</p>
      </div>
      <div class="flex items-center gap-2 text-[11px] text-[#96939e]"><span class="size-1.5 rounded-full bg-[#83d8a8]"></span> Runs on this device</div>
    </div>

    <section class="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div class="min-w-0 overflow-hidden rounded-[22px] border border-white/[0.09] bg-[#17181d] shadow-[0_24px_80px_#0005]">
        <div class="flex h-12 items-center justify-between border-b border-white/[0.07] px-4 sm:px-5">
          <div class="flex min-w-0 items-center gap-2 text-xs"><span class="size-2 rounded-full bg-[#a99bdf]"></span><span class="truncate font-medium">{selectedName}</span></div>
          <span class="text-[10px] uppercase tracking-[.14em] text-[#aaa6b7]">3D viewer · {measurementUnit === 'source' ? 'source units' : measurementUnit}</span>
        </div>
        <div role="region" aria-label="3D model viewport and drop target" bind:this={viewport} class:dragging={isDragging} class:expanded={fullscreenMode === 'expanded'} ondragover={(event) => { event.preventDefault(); isDragging = true; }} ondragleave={() => isDragging = false} ondrop={handleDrop} class="viewer relative h-[52vh] min-h-[340px] max-h-[680px] sm:h-[62vh]">
          <div class="absolute left-3 top-3 z-20 flex max-w-[calc(100%-24px)] flex-wrap gap-1 rounded-xl border border-white/10 bg-[#101114cc] p-1.5 backdrop-blur-md">
            <button onclick={() => setCameraView('iso')} aria-pressed={viewPreset === 'iso'} class:cad-active={viewPreset === 'iso'} class="cad-control">Iso</button>
            <button onclick={() => setCameraView('top')} aria-pressed={viewPreset === 'top'} class:cad-active={viewPreset === 'top'} class="cad-control">Top</button>
            <button onclick={() => setCameraView('front')} aria-pressed={viewPreset === 'front'} class:cad-active={viewPreset === 'front'} class="cad-control">Front</button>
            <button onclick={() => setCameraView('right')} aria-pressed={viewPreset === 'right'} class:cad-active={viewPreset === 'right'} class="cad-control">Right</button>
          </div>
          <div class="absolute left-3 top-[54px] z-20 flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#101114cc] p-1.5 backdrop-blur-md sm:left-auto sm:right-3 sm:top-3 sm:justify-end">
            {#if hasCadTools}
              <button onclick={toggleTechnicalView} aria-pressed={technicalView} class:cad-active={technicalView} class="cad-control">{technicalView ? 'CAD on' : 'CAD'}</button>
            {/if}
            <button onclick={toggleMeasureMode} aria-pressed={measureMode} class:cad-active={measureMode} class="cad-control" disabled={!isReady}>Measure</button>
            <button onclick={() => setSectionEnabled(!sectionEnabled)} aria-pressed={sectionEnabled} class:cad-active={sectionEnabled} class="cad-control" disabled={!isReady}>Clip</button>
            <button
              onclick={() => void toggleFullscreen()}
              aria-label={fullscreenMode ? 'Exit full screen' : 'Enter full screen'}
              aria-pressed={fullscreenMode !== null}
              aria-keyshortcuts="Escape"
              title={fullscreenMode ? 'Exit full screen (Esc)' : 'Expand the 3D viewer to full screen'}
              class:cad-active={fullscreenMode !== null}
              class="cad-control"
              disabled={!isReady}
            >
              {fullscreenMode ? '⤢ Exit' : '⛶ Full screen'}
            </button>
          </div>
          {#if measureMode || measurementResult || sectionEnabled}
            <div class="viewer-tool-sheet" role="region" aria-label="Active viewer tools">
              <div class="viewer-tool-sheet-header sm:hidden">
                <div class="min-w-0">
                  <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#a9c7ff]">Active tools</p>
                  <div class="mt-1 flex items-center gap-2 text-[10px] text-[#e8e5ef]">
                    {#if measureMode || measurementResult}<span>Measure</span>{/if}
                    {#if sectionEnabled}<span>Clip</span>{/if}
                  </div>
                </div>
                <button
                  type="button"
                  class="viewer-tool-sheet-toggle"
                  onclick={() => (mobileToolsExpanded = !mobileToolsExpanded)}
                  aria-expanded={mobileToolsExpanded}
                  aria-controls="mobile-tool-sheet-content"
                >
                  <span>{mobileToolsExpanded ? 'Collapse tools' : 'Expand tools'}</span>
                  <svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" class:rotate-180={mobileToolsExpanded}>
                    <path d="m5 7 5 5 5-5" />
                  </svg>
                </button>
              </div>
              <div id="mobile-tool-sheet-content" class="viewer-tool-sheet-content" class:mobile-collapsed={!mobileToolsExpanded}>
                {#if measureMode || measurementResult}
                  <div class="measurement-panel absolute left-3 top-[100px] z-20 max-w-[min(320px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114e8] p-3 shadow-xl backdrop-blur-md">
                    <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#a9c7ff]">Surface measurement</p>
                    <div class="mt-2 flex items-center gap-2">
                      <label for="measure-type" class="text-[10px] text-[#aaa6b7]">Tool</label>
                      <select id="measure-type" value={measurementType} onchange={(event) => setMeasurementType(event.currentTarget.value as 'distance' | 'angle')} class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white">
                        <option value="distance">Distance · 2 points</option>
                        <option value="angle">Angle · 3 points</option>
                      </select>
                    </div>
                    <p class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{measurePrompt}</p>
                    {#if measurementResult}
                      <p class="mt-2 text-xl font-semibold tabular-nums text-white">{measurementResult}</p>
                    {/if}
                    <div class="mt-2 flex items-center gap-2">
                      {#if measurementType === 'distance' && measurementUnit !== 'source'}
                        <select aria-label="Measurement display unit" value={measurementUnit} onchange={(event) => setMeasurementUnit(event.currentTarget.value as MeasurementUnit)} class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white">
                          <option value="mm">mm</option>
                          <option value="cm">cm</option>
                          <option value="in">in</option>
                        </select>
                      {:else if measurementType === 'distance'}
                        <span class="text-[10px] text-[#aaa6b7]">Source units</span>
                      {:else}
                        <span class="text-[10px] text-[#aaa6b7]">Degrees</span>
                      {/if}
                      <button onclick={clearMeasurement} class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10">Clear</button>
                      <button onclick={toggleMeasureMode} class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10">{measureMode ? 'Done' : 'Resume'}</button>
                    </div>
                  </div>
                {/if}
                {#if sectionEnabled}
                        </div>
                      </div>
                      <button
                        type="button"
                        class="viewer-tool-sheet-toggle"
                        onclick={() => (mobileToolsExpanded = !mobileToolsExpanded)}
                        aria-expanded={mobileToolsExpanded}
                        aria-controls="mobile-tool-sheet-content"
                      >
                        <span>{mobileToolsExpanded ? 'Collapse tools' : 'Expand tools'}</span>
                        <svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" class:rotate-180={mobileToolsExpanded}>
                          <path d="m5 7 5 5 5-5" />
                        </svg>
                      </button>
                    </div>
                    <div id="mobile-tool-sheet-content" class="viewer-tool-sheet-content" class:mobile-collapsed={!mobileToolsExpanded}>
                      {#if measureMode || measurementResult}
                        <div class="measurement-panel absolute left-3 top-[100px] z-20 max-w-[min(320px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114e8] p-3 shadow-xl backdrop-blur-md">
                    <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#a9c7ff]">Surface measurement</p>
                    <div class="mt-2 flex items-center gap-2">
                      <label for="measure-type" class="text-[10px] text-[#aaa6b7]">Tool</label>
                      <select id="measure-type" value={measurementType} onchange={(event) => setMeasurementType(event.currentTarget.value as 'distance' | 'angle')} class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white">
                        <option value="distance">Distance · 2 points</option>
                        <option value="angle">Angle · 3 points</option>
                      </select>
                    </div>
                    <p class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{measurePrompt}</p>
                    {#if measurementResult}
                      <p class="mt-2 text-xl font-semibold tabular-nums text-white">{measurementResult}</p>
                    {/if}
                    <div class="mt-2 flex items-center gap-2">
                      {#if measurementType === 'distance' && measurementUnit !== 'source'}
                        <select aria-label="Measurement display unit" value={measurementUnit} onchange={(event) => setMeasurementUnit(event.currentTarget.value as MeasurementUnit)} class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white">
                          <option value="mm">mm</option>
                          <option value="cm">cm</option>
                          <option value="in">in</option>
                        </select>
                      {:else if measurementType === 'distance'}
                        <span class="text-[10px] text-[#aaa6b7]">Source units</span>
                      {:else}
                        <span class="text-[10px] text-[#aaa6b7]">Degrees</span>
                      {/if}
                      <button onclick={clearMeasurement} class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10">Clear</button>
                      <button onclick={toggleMeasureMode} class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10">{measureMode ? 'Done' : 'Resume'}</button>
                    </div>
                  </div>
                {/if}
                          {#if sectionEnabled}
                  <div class="clipping-panel absolute bottom-16 left-3 z-20 w-[min(280px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114ed] p-3 shadow-xl backdrop-blur-md">
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#8abfff]">Clip plane</p>
                      <button onclick={() => setSectionEnabled(false)} aria-label="Close clip plane" class="rounded-md px-2 py-1 text-xs text-[#aaa6b7] hover:bg-white/10">✕</button>
                    </div>
                    <div class="mt-2 flex items-center justify-between gap-2">
                      <label for="section-axis" class="text-[10px] text-[#aaa6b7]">Axis</label>
                      <select id="section-axis" value={sectionAxis} onchange={(event) => setSectionAxis(event.currentTarget.value as 'x' | 'y' | 'z')} class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white">
                        <option value="x">X axis</option>
                        <option value="y">Y axis</option>
                        <option value="z">Z axis</option>
                      </select>
                    </div>
                    <input aria-label="Clip plane offset" class="mt-3 w-full accent-[#8abfff]" type="range" min={sectionMin} max={sectionMax} step={(sectionMax - sectionMin) / 200} value={sectionOffset} oninput={(event) => setSectionOffset(Number(event.currentTarget.value))} />
                    <div class="mt-1 flex justify-between text-[9px] tabular-nums text-[#aaa6b7]">
                      <span>{sectionMin.toFixed(1)}</span><strong class="text-[#e3e0e8]">{sectionOffset.toFixed(2)} {measurementUnit === 'source' ? 'source units' : 'mm model units'}</strong><span>{sectionMax.toFixed(1)}</span>
                    </div>
                    <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">Hides geometry on the negative side of the plane. This preview does not generate a solid cut cap.</p>
                    <button onclick={() => setSectionOffset(0)} class="mt-2 rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10">Centre plane</button>
                  </div>
                {/if}
                    </div>
                  </div>
                {/if}
          {#if technicalView}
            <div class="absolute left-3 top-[100px] z-20 flex max-w-[calc(100%-24px)] flex-wrap gap-1.5">
              {#if selectedDesign === 'plain-bangle'}
                <span class="cad-measure measure-outer">OD <strong>65.00 mm</strong></span>
                <span class="cad-measure measure-inner">ID <strong>58.00 mm</strong></span>
                <span class="cad-measure measure-section">SECTION <strong>Ø3.50 mm</strong></span>
              {:else if selectedDesign === 'wrapped-gold-bangle'}
                <span class="cad-measure measure-outer">FORM <strong>single bangle</strong></span>
                <span class="cad-measure measure-inner">DETAIL <strong>triple wraps</strong></span>
                <span class="cad-measure measure-section">FINISH <strong>polished gold</strong></span>
              {/if}
            </div>
            {#if selectedDesign === 'plain-bangle'}
            <div class="absolute bottom-16 right-3 z-20 hidden w-[116px] sm:block rounded-xl border border-white/10 bg-[#101114e8] p-2.5 shadow-xl backdrop-blur-md">
              <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#a99bdf]">Section A–A</p>
              <svg viewBox="0 0 92 66" class="mt-1 w-full" role="img" aria-label="Schematic circular bangle section, 3.50 millimetres diameter">
                <circle cx="46" cy="29" r="20" fill="#e9bd5d" fill-opacity=".18" stroke="#f0cb78" stroke-width="1.5"/>
                <path d="M17 29H75M46 0V58" stroke="#8b94a5" stroke-width=".7" stroke-dasharray="2.5 2.5"/>
                <path d="M21 9 27 15M71 9 65 15" stroke="#f0cb78" stroke-width="1"/>
                <text x="46" y="63" text-anchor="middle" fill="#e8e3f2" font-size="7">Ø3.50 mm</text>
              </svg>
              <p class="text-[8px] leading-3 text-[#aaa6b7]">Section schematic · not to scale</p>
            </div>
            {/if}
          {/if}
          {#if !isReady}<div class="absolute inset-0 grid place-items-center text-sm text-[#aaa6b7]">Preparing 3D view…</div>{/if}
          {#if isDragging}<div class="pointer-events-none absolute inset-4 z-10 grid place-items-center rounded-2xl border-2 border-dashed border-[#c0b1ff] bg-[#b6a4ff18] text-sm font-semibold text-[#e0d8ff]">Drop your model to open</div>{/if}
          <div class="pointer-events-none absolute bottom-4 left-4 rounded-full border border-white/10 bg-[#101114bb] px-3 py-2 text-[10px] text-[#aaa6b7] backdrop-blur">Drag to orbit · Pinch or scroll to zoom</div>
          <div class="absolute bottom-4 right-4 flex gap-2">
            <button onclick={toggleRotation} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady || measureMode}>{rotationEnabled ? 'Ⅱ Pause rotation' : '↻ Auto rotate'}</button>
            <button onclick={resetView} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady}>⌖ Reset view</button>
            <button onclick={captureViewport} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady} title="Export viewport as PNG">↧ PNG</button>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 sm:px-5">
          <span class="text-[11px] text-[#aaa6b7]">Viewer canvas <span class="px-1.5 text-white/20">/</span> {measureMode ? 'Measurement mode' : 'Orbit controls enabled'}</span>
          <span class="text-[11px] text-[#aaa6b7]">GLB · GLTF · OBJ · STL</span>
        </div>
      </div>

      <aside class="flex w-full min-w-0 flex-col gap-4">
        <section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-labelledby="preset-models-heading">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Public catalogue</p>
            <span class="rounded-full border border-white/10 px-2 py-1 text-[10px] tabular-nums text-[#aaa6b7]">{presets.length} presets</span>
          </div>
          <h2 id="preset-models-heading" class="mt-2 text-lg font-semibold tracking-[-.04em]">Preset models</h2>
          <p class="mt-1 text-xs leading-5 text-[#92909b]">Reviewed public models maintained in this repository. They stay separate from your private uploads.</p>
          {#if presets.length > 0}
            <label class="mt-4 block">
              <span class="sr-only">Search preset models</span>
              <input bind:value={presetSearch} type="search" placeholder="Search presets…" aria-label="Search preset models" class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white placeholder:text-[#6f6b78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]" />
            </label>
          {/if}
          {#if presetLoading}
            <p class="mt-4 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]" role="status">Loading the public model catalogue…</p>
          {:else if presetError}
            <div class="mt-4 rounded-xl border border-[#ff9e9e33] bg-[#ff9e9e0b] p-3" role="alert">
              <p class="text-xs leading-5 text-[#ffb2b2]">{presetError}</p>
              <button type="button" onclick={() => void refreshPresets()} class="mt-3 min-h-9 rounded-lg border border-white/10 px-3 text-[11px] font-semibold text-[#e8e5ef] hover:bg-white/10">Retry</button>
            </div>
          {:else if presets.length === 0}
            <div class="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[.02] p-4">
              <div class="grid size-10 place-items-center rounded-xl bg-[#b6a4ff18] text-[#d2c8ff]" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3.5 7.2 8.5 5 8.5-5M12 12v10"/></svg>
              </div>
              <p class="mt-3 text-sm font-semibold text-[#e8e5ef]">The public catalogue is ready for its first models.</p>
              <p class="mt-2 text-xs leading-5 text-[#aaa6b7]">No community-reviewed presets have been added yet. Your own imports remain private in My models below.</p>
              <a href="https://github.com/leenusdarnal/MeshSpace/blob/main/docs/MODEL-CONTRIBUTIONS.md" target="_blank" rel="noreferrer" class="mt-3 inline-flex min-h-10 items-center text-xs font-semibold text-[#cfc4ff] underline decoration-[#cfc4ff66] underline-offset-4 hover:text-white">Read how to contribute a model ↗</a>
            </div>
          {:else if presets.filter((preset) => `${preset.name} ${preset.description} ${preset.category}`.toLowerCase().includes(presetSearch.trim().toLowerCase())).length === 0}
            <p class="mt-4 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]">No presets match “{presetSearch}”. Try another search.</p>
          {:else}
            <ul class="mt-4 space-y-2">
              {#each presets.filter((preset) => `${preset.name} ${preset.description} ${preset.category}`.toLowerCase().includes(presetSearch.trim().toLowerCase())) as preset (preset.id)}
                <li class="rounded-xl border border-white/[.07] bg-white/[.025] p-3">
                  <div class="flex items-start gap-3">
                    {#if preset.previewUrl}
                      <img src={preset.previewUrl} alt="" loading="lazy" class="size-14 shrink-0 rounded-lg border border-white/10 bg-[#101114] object-cover" />
                    {:else}
                      <div class="grid size-14 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#101114] text-[#c0b1ff]" aria-hidden="true">◇</div>
                    {/if}
                    <div class="min-w-0 flex-1">
                      <h3 class="truncate text-xs font-semibold text-[#e8e5ef]">{preset.name}</h3>
                      <p class="mt-1 line-clamp-2 text-[10px] leading-4 text-[#aaa6b7]">{preset.description}</p>
                      <p class="mt-1 text-[9px] uppercase tracking-[.1em] text-[#8f8b99]">{preset.category} · GLB · {formatBytes(preset.byteSize)}</p>
                    </div>
                  </div>
                  <div class="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" onclick={() => void loadPreset(preset)} disabled={!isReady || isImporting || presetCacheBusyId !== null} class="flex min-h-10 items-center justify-center rounded-lg bg-[#c0b1ff] px-2 text-[11px] font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff] disabled:cursor-not-allowed disabled:opacity-50">Open preset</button>
                    {#if offlinePresetIds.includes(preset.id)}
                      <button type="button" onclick={() => void removePresetFromOffline(preset)} disabled={isImporting || presetCacheBusyId !== null} class="min-h-10 rounded-lg border border-[#83d8a855] px-2 text-[11px] font-semibold text-[#a5e5be] transition hover:bg-[#83d8a814] disabled:cursor-not-allowed disabled:opacity-50">{presetCacheBusyId === preset.id && presetCacheBusyAction === 'remove' ? 'Removing…' : 'Remove offline'}</button>
                    {:else}
                      <button type="button" onclick={() => void savePresetForOffline(preset)} disabled={isImporting || presetCacheBusyId !== null} class="min-h-10 rounded-lg border border-white/15 px-2 text-[11px] font-semibold text-[#d7d2e4] transition hover:bg-white/[.06] disabled:cursor-not-allowed disabled:opacity-50">{presetCacheBusyId === preset.id && presetCacheBusyAction === 'save' ? 'Saving…' : 'Save offline'}</button>
                    {/if}
                  </div>
                  {#if offlinePresetIds.includes(preset.id)}
                    <p class="mt-2 text-[9px] text-[#9bdcb1]">Saved on this device for offline viewing</p>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
          {#if activePreset}
            <div class="mt-4 border-t border-white/[.07] pt-3" aria-label="Selected preset attribution">
              <p class="text-[9px] font-semibold uppercase tracking-[.14em] text-[#a99bdf]">Selected preset · attribution</p>
              <p class="mt-2 text-[11px] font-semibold text-[#e8e5ef]">{activePreset.creator} · {activePreset.license}</p>
              <p class="mt-1 text-[10px] leading-4 text-[#aaa6b7]">{activePreset.attribution}</p>
              <a href={activePreset.sourceUrl} target="_blank" rel="noreferrer" class="mt-2 inline-flex min-h-9 items-center text-[10px] font-semibold text-[#cfc4ff] underline underline-offset-4">View original source ↗</a>
            </div>
          {/if}
        </section>
        <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
          <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Sample designs</p>
          <h2 class="mt-2 text-lg font-semibold tracking-[-.04em]">Explore sample designs.</h2>
          <p class="mt-1 text-xs leading-5 text-[#92909b]">Try an included example, or import your own model.</p>
          <div class="mt-4 space-y-2">
            <button onclick={() => selectStarterDesign('plain-bangle')} aria-pressed={selectedDesign === 'plain-bangle'} class="design-option" class:design-selected={selectedDesign === 'plain-bangle'}>
              <span class="design-icon">○</span>
              <span class="min-w-0 flex-1">
                <span class="block text-xs font-semibold text-[#e8e5ef]">Plain Gold Bangle</span>
                <span class="mt-1 block text-[10px] text-[#aaa6b7]">Single smooth circular hoop</span>
              </span>
              {#if selectedDesign === 'plain-bangle'}<span class="text-[10px] text-[#c0b1ff]">Selected</span>{/if}
            </button>
            <button onclick={() => selectStarterDesign('wrapped-gold-bangle')} aria-pressed={selectedDesign === 'wrapped-gold-bangle'} class="design-option" class:design-selected={selectedDesign === 'wrapped-gold-bangle'}>
              <span class="design-icon">◎</span>
              <span class="min-w-0 flex-1">
                <span class="block text-xs font-semibold text-[#e8e5ef]">Wrapped Gold Bangle</span>
                <span class="mt-1 block text-[10px] text-[#aaa6b7]">Single polished hoop with four triple-wrap bands</span>
              </span>
              {#if selectedDesign === 'wrapped-gold-bangle'}<span class="text-[10px] text-[#c0b1ff]">Selected</span>{/if}
            </button>
          </div>
          {#if selectedDesign === 'custom'}
            <p class="mt-3 text-[10px] leading-4 text-[#c1b7e8]">Your imported model is open. Choose a sample design to switch back.</p>
          {/if}
        </div>
        <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
          <div class="flex items-center justify-between">
            <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Your library</p>
            <span class="rounded-full border border-white/10 px-2 py-1 text-[10px] text-[#aaa6b7]">{savedModels.length} saved</span>
          </div>
          <h2 class="mt-2 text-lg font-semibold tracking-[-.04em]">Your models, close at hand.</h2>
          <p class="mt-2 text-xs leading-5 text-[#92909b]">Saved in this browser on this device. Nothing is uploaded. Browser data can be cleared, so keep your original files too.</p>
          <button onclick={() => fileInput.click()} disabled={!isReady} class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#c0b1ff] px-4 py-3 text-xs font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff]">＋ Import a model</button>
          <input bind:this={fileInput} class="hidden" type="file" accept=".glb,.gltf,.obj,.stl,.step,.stp" onchange={(event) => { const file = event.currentTarget.files?.[0]; if (file) void loadFile(file); event.currentTarget.value = ''; }} />
          {#if isImporting}
            <div class="mt-4 rounded-xl border border-[#b6a4ff35] bg-[#b6a4ff0c] p-3" role="status" aria-live="polite" aria-busy="true">
              <div class="flex items-center justify-between gap-3">
                <span class="min-w-0 text-xs text-[#d8d0f4]">{importStatus}</span>
                <button type="button" onclick={cancelImport} class="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold text-[#e8e5ef] transition hover:bg-white/10">Cancel</button>
              </div>
              <div class="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                <div class="h-full w-1/3 animate-pulse rounded-full bg-[#c0b1ff]"></div>
              </div>
              <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">Import stages are shown without inventing a percentage. Your current model stays open until the new one is ready.</p>
            </div>
          {/if}
          {#if error}<p role="alert" class="mt-3 break-words text-xs leading-5 text-[#ff9e9e]">{error}</p>{/if}
          {#if notice}<p aria-live="polite" class="mt-3 break-words text-xs leading-5 text-[#c1b7e8]">{notice}</p>{/if}
          {#if !storageAvailable}<p class="mt-3 text-xs leading-5 text-[#f2c58b]">Local library is unavailable. You can still open a model for this session.</p>{/if}
          {#if fileName}<div class="mt-4 flex items-center justify-between gap-2 rounded-lg bg-white/[.045] px-3 py-2"><span class="truncate text-[11px] text-[#c9c5d2]">{fileName}</span><span class="text-[10px] text-[#83d8a8]">Loaded</span></div>{/if}
          <div class="mt-4 border-t border-white/[.07] pt-3">
            {#if savedModels.length === 0}
              <p class="py-3 text-xs leading-5 text-[#aaa6b7]">No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.</p>
            {:else}
              <ul class="space-y-2">
                {#each savedModels as model (model.id)}
                  <li class="flex items-center gap-2 rounded-xl bg-white/[.035] p-2">
                    <button class="min-w-0 flex-1 text-left" onclick={() => void openSavedModel(model.id)} aria-label={`Open ${model.name}`}>
                      <span class="block truncate text-xs font-medium text-[#d9d6e0]">{model.name}</span>
                      <span class="mt-1 block text-[10px] uppercase tracking-[.12em] text-[#aaa6b7]">{model.format} · {formatBytes(model.size)}</span>
                    </button>
                    <button class="rounded-lg px-2 py-2 text-[10px] text-[#a49eaf] transition hover:bg-white/[.07] hover:text-[#ffaaaa]" onclick={() => void removeSavedModel(model.id)} aria-label={`Remove ${model.name} from library`}>Remove</button>
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        </div>
        {#if modelStats}
          <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
            <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Model inspector</p>
            <h2 class="mt-2 text-lg font-semibold tracking-[-.04em]">Geometry at a glance</h2>
            <p class="mt-2 text-[11px] leading-5 text-[#92909b]">{modelDimensionNote}</p>
            <div class="mt-4 grid grid-cols-3 gap-2">
              <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[0]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.width)}</span></div>
              <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[1]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.height)}</span></div>
              <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[2]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.depth)}</span></div>
            </div>
            <dl class="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-white/[.07] pt-3">
              <div><dt class="text-[10px] text-[#aaa6b7]">Meshes</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.meshCount)}</dd></div>
              <div><dt class="text-[10px] text-[#aaa6b7]">Materials</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.materialCount)}</dd></div>
              <div><dt class="text-[10px] text-[#aaa6b7]">Vertices</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.vertexCount)}</dd></div>
              <div><dt class="text-[10px] text-[#aaa6b7]">Triangles</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.triangleCount)}</dd></div>
            </dl>
          </div>
        {/if}
        {#if modelParts.length > 0}
          <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
            <div class="flex items-center justify-between gap-2">
              <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Model browser</p>
              <span class="text-[10px] tabular-nums text-[#aaa6b7]">{modelParts.filter((part) => part.visible).length}/{modelParts.length} visible</span>
            </div>
            <div class="mt-3 flex gap-2">
              <button onclick={() => setAllModelPartsVisible(true)} class="rounded-lg border border-white/10 px-2.5 py-2 text-[10px] text-[#c9c5d2] hover:bg-white/10">Show all</button>
              <button onclick={() => setAllModelPartsVisible(false)} class="rounded-lg border border-white/10 px-2.5 py-2 text-[10px] text-[#c9c5d2] hover:bg-white/10">Hide all</button>
            </div>
            {#if modelParts.length > 6}
              <input bind:value={partSearch} type="search" placeholder="Find a mesh…" aria-label="Search model meshes" class="mt-3 min-h-9 w-full rounded-lg border border-white/10 bg-[#101114] px-3 text-xs text-white placeholder:text-[#6f6b78]" />
            {/if}
            <ul class="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {#each modelParts.filter((part) => part.name.toLowerCase().includes(partSearch.trim().toLowerCase())) as part (part.id)}
                <li>
                  <button onclick={() => toggleModelPart(part.id)} aria-pressed={part.visible} class="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-white/[.06]">
                    <span class="grid size-6 shrink-0 place-items-center rounded-md bg-white/[.05] text-[#a99bdf]">◇</span>
                    <span class="min-w-0 flex-1 truncate text-[#d9d6e0]">{part.name}</span>
                    <span class="text-[9px] uppercase tracking-[.08em] text-[#aaa6b7]">{part.visible ? 'Visible' : 'Hidden'}</span>
                    <span class="text-[#aaa6b7]">{part.visible ? '◉' : '○'}</span>
                  </button>
                </li>
              {/each}
            </ul>
            <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">Visibility applies to mesh objects. This is a mesh list, not a full CAD assembly constraint tree.</p>
          </div>
        {/if}
        {#if hasCadTools}
        <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
          <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">{selectedDesign === 'plain-bangle' ? 'Source dimensions' : 'Design details'}</p>
          {#if selectedDesign === 'plain-bangle'}
            <dl class="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div><dt class="text-[#aaa6b7]">Outer diameter</dt><dd class="mt-1 font-semibold tabular-nums">65.00 mm</dd></div>
              <div><dt class="text-[#aaa6b7]">Inner diameter</dt><dd class="mt-1 font-semibold tabular-nums">58.00 mm</dd></div>
              <div><dt class="text-[#aaa6b7]">Section diameter</dt><dd class="mt-1 font-semibold tabular-nums">3.50 mm</dd></div>
              <div><dt class="text-[#aaa6b7]">Centreline diameter</dt><dd class="mt-1 font-semibold tabular-nums">61.50 mm</dd></div>
            </dl>
            <p class="mt-3 text-[10px] leading-4 text-[#aaa6b7]">Gold is a visual material only; it does not certify alloy or physical finish.</p>
          {:else if selectedDesign === 'wrapped-gold-bangle'}
            <dl class="mt-4 space-y-3 text-xs">
              <div class="flex items-center justify-between gap-3"><dt class="text-[#aaa6b7]">Hoops</dt><dd class="font-semibold">1 circular ring</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-[#aaa6b7]">Decorative detail</dt><dd class="font-semibold">4 clusters × 3 wraps</dd></div>
              <div class="flex items-center justify-between gap-3"><dt class="text-[#aaa6b7]">Finish</dt><dd class="font-semibold">Polished gold appearance</dd></div>
            </dl>
            <p class="mt-3 text-[10px] leading-4 text-[#aaa6b7]">Reconstructed visually from the supplied photograph. No real-world size or manufacturing dimensions were provided.</p>
          {/if}
        </div>
        {/if}
        <div class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5">
          <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Quick tips</p>
          <ul class="mt-4 space-y-3 text-xs leading-5 text-[#aaa6b7]">
            <li class="flex gap-3"><span class="text-[#c0b1ff]">01</span> Drag to orbit around your model.</li>
            <li class="flex gap-3"><span class="text-[#c0b1ff]">02</span> Pinch or scroll to zoom in and out.</li>
            <li class="flex gap-3"><span class="text-[#c0b1ff]">03</span> Drop a file anywhere in the viewport.</li>
          </ul>
        </div>
        <div class="rounded-[20px] border border-[#b6a4ff25] bg-[#b6a4ff0a] p-5">
          <p class="text-xs font-semibold text-[#d2c8ff]">Made for the curious.</p>
          <p class="mt-2 text-[11px] leading-5 text-[#9691a8]">A lightweight 3D space that works on your phone, tablet and desktop.</p>
        </div>
      </aside>
    </section>
    <footer class="mt-8 flex flex-wrap justify-between gap-2 text-[10px] text-[#aaa6b7]"><span>MeshSpace · Your 3D workspace</span><span>Models are processed locally in your browser</span></footer>
  </main>
</div>

<style>
  .viewer :global(canvas) { display:block; width:100%; max-width:100%; height:100%; touch-action:none; }
  .viewer:fullscreen,
  .viewer.expanded {
    position: fixed;
    inset: 0;
    z-index: 1000;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    min-height: 100vh;
    min-height: 100dvh;
    max-height: none;
    margin: 0;
    border: 0;
    border-radius: 0;
    background: #17181d;
  }
  .viewer:fullscreen::backdrop { background: #101114; }
  .viewer.dragging { outline: 2px solid #b6a4ff; outline-offset: -5px; }
  .viewer-tool-sheet { display: block; }
  .viewer-tool-sheet-content { display: contents; }
  .viewer-tool-sheet-header { display: none; }
  @media (max-width: 639px) {
    .viewer-tool-sheet {
      position: absolute;
      inset-inline: 12px;
      bottom: 68px;
      z-index: 30;
      display: flex;
      min-height: 0;
      max-height: min(30dvh, 240px);
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }
    .viewer-tool-sheet-header {
      display: flex;
      min-height: 48px;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border: 1px solid #ffffff20;
      border-radius: 14px;
      padding: 7px 9px 7px 13px;
      background: #101114f2;
      box-shadow: 0 12px 35px #0008;
      backdrop-filter: blur(14px);
      pointer-events: auto;
    }
    .viewer-tool-sheet-toggle {
      display: inline-flex;
      min-height: 44px;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 1px solid #ffffff20;
      border-radius: 10px;
      padding: 0 11px;
      color: #e8e5ef;
      font-size: 11px;
      font-weight: 600;
    }
    .viewer-tool-sheet-toggle:focus-visible {
      outline: 2px solid #c0b1ff;
      outline-offset: 2px;
    }
    .viewer-tool-sheet-content {
      display: flex;
      min-height: 0;
      flex-direction: column;
      gap: 8px;
      max-height: min(22dvh, 180px);
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      pointer-events: auto;
    }
    .viewer-tool-sheet-content.mobile-collapsed { display: none; }
    .viewer-tool-sheet-content > .measurement-panel,
    .viewer-tool-sheet-content > .clipping-panel {
      position: static;
      inset: auto;
      width: 100%;
      max-width: none;
      flex: none;
      border-radius: 14px;
    }
    .viewer-tool-sheet-content button,
    .viewer-tool-sheet-content select,
    .viewer-tool-sheet-content input[type="range"] {
      min-height: 44px;
    }
  }
  @media (max-width: 639px) and (max-height: 700px) {
    .viewer-tool-sheet {
      bottom: 64px;
      max-height: min(24dvh, 160px);
    }
    .viewer-tool-sheet-content {
      max-height: min(16dvh, 108px);
    }
  }
  .design-option { display:flex; width:100%; min-width:0; min-height:64px; align-items:center; gap:.7rem; border:1px solid #ffffff12; border-radius:12px; padding:.7rem; text-align:left; transition:background 160ms ease,border-color 160ms ease; }
  .design-option:hover { background:#ffffff08; }
  .design-option:focus-visible { outline:2px solid #c0b1ff; outline-offset:2px; }
  .design-option.design-selected { border-color:#c0b1ff88; background:#b6a4ff12; }
  .design-icon { display:grid; width:32px; height:32px; flex-shrink:0; place-items:center; border-radius:9px; background:#b6a4ff18; color:#d2c8ff; font-size:20px; }
  .cad-control { min-height: 44px; border-radius: 8px; padding: 0.55rem 0.7rem; color: #b7b3c2; font-size: 11px; font-weight: 600; transition: background 160ms ease, color 160ms ease; }
  .cad-control:hover { background: #ffffff16; color: #fff; }
  .cad-control:focus-visible { outline: 2px solid #c0b1ff; outline-offset: 2px; }
  .cad-control.cad-active { background: #c0b1ff; color: #211d2d; }
  .cad-measure { display: inline-flex; align-items: center; gap: 0.42rem; border: 1px solid #ffffff20; border-radius: 999px; padding: 0.45rem 0.7rem; background: #101114dc; color: #d7d4de; font-size: 10px; letter-spacing: .04em; backdrop-filter: blur(10px); }
  .cad-measure strong { color: #fff; font-variant-numeric: tabular-nums; }
  .measure-outer { border-color: #a9c7ff75; }
  .measure-inner { border-color: #8de2c075; }
  .measure-section { border-color: #f0cb7875; }
  .viewer input[type="range"] { cursor: pointer; accent-color: #8abfff; }
  .viewer button:disabled { opacity: .45; cursor: not-allowed; }
</style>