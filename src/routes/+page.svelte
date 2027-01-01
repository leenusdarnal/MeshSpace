<script lang="ts">
  import { onMount } from 'svelte';
  import OfflineStatus from '../lib/components/OfflineStatus.svelte';
  import ViewerToolbar from '../lib/components/ViewerToolbar.svelte';
  import ViewerCanvas from '../lib/components/ViewerCanvas.svelte';
  import MeasurementPanel from '../lib/components/MeasurementPanel.svelte';
  import ClippingPanel from '../lib/components/ClippingPanel.svelte';
  import PersonalModelLibrary from '../lib/components/PersonalModelLibrary.svelte';
  import ModelInspector from '../lib/components/ModelInspector.svelte';
  import ImportFeedback from '../lib/components/ImportFeedback.svelte';
  import type * as THREE from 'three';
  import type { OrbitControls as OrbitControlsType } from 'three/addons/controls/OrbitControls.js';
  import type { ModelStats } from '../lib/models/inspect';
  import { disposeThreeObject } from '../lib/models/dispose';
  import type { ImportProgress } from '../lib/models/import';
  import { createModelLibrary, type ModelSummary } from '../lib/models/library';
  import { calculateAngleDegrees, formatMeasuredDistance, type MeasurementUnit } from '../lib/models/measurement';
  import { getDefaultCameraPosition, getFloorGridDimensions, getGroundGridY, getRendererPixelRatio } from '../lib/models/viewer-layout';
  import { orientWristwatchForViewer } from '../lib/models/showcase-orientation';
  import { restoreModelOrientation, rotateModelAroundLocalAxis, type ModelOrientationAxis } from '../lib/models/model-orientation';
  import { STUDIO_LIGHTING } from '../lib/models/studio-lighting';

  let viewport = $state<HTMLDivElement>(undefined!);
  let fileInput: HTMLInputElement;
  let renderer: THREE.WebGLRenderer | undefined;
  let invalidateRender: (() => void) | undefined;
  let floorGrid: THREE.GridHelper | undefined;
  let threeRuntime: typeof import('three') | undefined;
  let scene: THREE.Scene;
  let camera: THREE.OrthographicCamera;
  let controls: OrbitControlsType;
  let modelImporterPromise: Promise<typeof import('../lib/models/import')> | undefined;
  let starterDesignModulesPromise: Promise<void> | undefined;
  let starterDesignLoading = $state(false);
  let startupModelController: AbortController | undefined;
  let inspectModelFn: typeof import('../lib/models/inspect').inspectModel | undefined;
  let activeObject = $state.raw<THREE.Object3D | undefined>(undefined);
  let modelBaseOrientation = $state.raw<THREE.Quaternion | undefined>(undefined);
  let modelOrientationOpen = $state(false);
  let modelOrientationStatus = $state('Original model orientation.');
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
  let mobileToolsExpanded = $state(false);
  let viewPreset = $state<'iso' | 'top' | 'front' | 'right'>('iso');
  let technicalView = $state(false);
  let hasCadTools = $state(true);
  let rotationEnabled = $state(true);
  let cameraHalfHeight = 43;
  let rotationBeforeMeasure = false;
  let selectedDesign = $state<'sample' | 'plain-bangle' | 'wrapped-gold-bangle' | 'custom'>('sample');
  let selectedName = $state('Loading wristwatch…');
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
  let modelDimensionNote = $state('Loading the bundled CC0 wristwatch sample.');
  let dimensionAxisLabels = $state(['Outer X · mm', 'Section · mm', 'Outer Z · mm']);
  let modelLibrary: ReturnType<typeof createModelLibrary> | undefined;
  let savedModels = $state<ModelSummary[]>([]);
  let storageAvailable = $state(true);
  let libraryLoading = $state(true);
  let libraryError = $state('');
  let notice = $state('');
  let fullscreenMode = $state<'native' | 'expanded' | null>(null);
  let workspacePanel = $state<'explore' | 'library' | 'inspect'>('explore');
  type AppearancePreference = 'system' | 'dark' | 'light';

  let themePreference = $state<AppearancePreference>('system');
  let theme = $state<'dark' | 'light'>('dark');
  let systemPrefersLight = $state(false);
  let appearanceMenuOpen = $state(false);
  let appearanceControl: HTMLDivElement | undefined;
  let appearanceButton: HTMLButtonElement | undefined;

  function applyThemePreference() {
    theme = themePreference === 'system'
      ? systemPrefersLight ? 'light' : 'dark'
      : themePreference;
    document.documentElement.dataset.meshspaceTheme = theme;
  }

  function setThemePreference(preference: AppearancePreference) {
    themePreference = preference;
    try {
      localStorage.setItem('meshspace-theme', preference);
    } catch {
      // The selection remains active for this session when storage is unavailable.
    }
    applyThemePreference();
    appearanceMenuOpen = false;
    appearanceButton?.focus();
  }

  function toggleAppearanceMenu() {
    appearanceMenuOpen = !appearanceMenuOpen;
  }

  onMount(() => {
    const systemColorScheme = window.matchMedia('(prefers-color-scheme: light)');
    systemPrefersLight = systemColorScheme.matches;
    try {
      const savedTheme = localStorage.getItem('meshspace-theme');
      if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
        themePreference = savedTheme;
      }
    } catch {
      // Keep the workspace usable when browser storage is unavailable.
    }
    applyThemePreference();

    const handleSystemColorSchemeChange = (event: MediaQueryListEvent) => {
      systemPrefersLight = event.matches;
      if (themePreference === 'system') applyThemePreference();
    };
    systemColorScheme.addEventListener('change', handleSystemColorSchemeChange);

    function handleAppearancePointerDown(event: PointerEvent) {
      if (!appearanceControl?.contains(event.target as Node)) appearanceMenuOpen = false;
    }
    document.addEventListener('pointerdown', handleAppearancePointerDown);

    void refreshLibrary();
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
      if (appearanceMenuOpen) {
        event.preventDefault();
        appearanceMenuOpen = false;
        appearanceButton?.focus();
        return;
      }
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
        const [three, controlsModule, inspectorModule, environmentModule] = await Promise.all([
          import('three'),
          import('three/addons/controls/OrbitControls.js'),
          import('../lib/models/inspect'),
          import('three/addons/environments/RoomEnvironment.js')
        ]);
        if (destroyed) return;

        threeRuntime = three;
        inspectModelFn = inspectorModule.inspectModel;

        scene = new three.Scene();
        scene.background = new three.Color('#17181d');
        camera = new three.OrthographicCamera(-48, 48, 48, -48, 0.1, 1000);
        scene.add(camera);
        camera.position.set(82, 62, 92);
        renderer = new three.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(getRendererPixelRatio(window.devicePixelRatio, viewport.clientWidth));
        renderer.localClippingEnabled = true;
        renderer.setSize(viewport.clientWidth, viewport.clientHeight);
        renderer.outputColorSpace = three.SRGBColorSpace;
        renderer.toneMapping = three.ACESFilmicToneMapping;
        renderer.toneMappingExposure = STUDIO_LIGHTING.toneMappingExposure;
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
        controls.autoRotate = false;
        rotationEnabled = false;
        raycaster = new three.Raycaster();
        sectionPlane = new three.Plane(new three.Vector3(1, 0, 0), 0);
        controls.autoRotateSpeed = 0.8;

        // Keep one fixed PMREM studio environment and a restrained three-point
        // rig. The previous five overlapping directionals plus high exposure
        // clipped metallic highlights and made reflections look inconsistent.
        scene.environmentIntensity = STUDIO_LIGHTING.environmentIntensity;
        scene.environmentRotation.set(...STUDIO_LIGHTING.environmentRotation);
        scene.add(new three.HemisphereLight(
          STUDIO_LIGHTING.hemisphere.skyColor,
          STUDIO_LIGHTING.hemisphere.groundColor,
          STUDIO_LIGHTING.hemisphere.intensity
        ));
        for (const source of STUDIO_LIGHTING.directional) {
          const light = new three.DirectionalLight(source.color, source.intensity);
          light.position.set(
            source.position[0],
            source.position[1],
            source.position[2]
          );
          light.target.position.set(
            source.target[0],
            source.target[1],
            source.target[2]
          );
          camera.add(light);
          camera.add(light.target);
        }
        floorGrid = new three.GridHelper(180, 36, 0x92b8c5, 0x587888);
        const floorGridMaterials = Array.isArray(floorGrid.material) ? floorGrid.material : [floorGrid.material];
        for (const material of floorGridMaterials) {
          material.transparent = true;
          material.opacity = 0.74;
          material.depthWrite = false;
        }
        scene.add(floorGrid);

        void selectSampleModel();

        const resize = () => {
          if (!renderer) return;
          const width = viewport.clientWidth;
          const height = viewport.clientHeight;
          updateCameraFrustum(width, height);
          renderer.setPixelRatio(getRendererPixelRatio(window.devicePixelRatio, width));
          renderer.setSize(width, height);
          invalidateRender?.();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(viewport);

        let scheduledRender = 0;
        let previousFrameTime = 0;
        let renderingFrame = false;
        let controlsInteracting = false;
        let dampingFramesRemaining = 0;
        const dampingFrameLimit = 60;

        function renderFrame(timestamp: number) {
          scheduledRender = 0;
          if (destroyed || document.hidden || !renderer) {
            previousFrameTime = 0;
            return;
          }

          const delta = previousFrameTime === 0
            ? 0
            : Math.min((timestamp - previousFrameTime) / 1000, 0.05);
          previousFrameTime = timestamp;

          let controlsMoving = false;
          renderingFrame = true;
          try {
            controlsMoving = controls.update(delta);
            renderer.render(scene, camera);
          } finally {
            renderingFrame = false;
          }

          if (controls.autoRotate) {
            requestRender();
          } else if (!controlsInteracting && controlsMoving && dampingFramesRemaining > 0) {
            dampingFramesRemaining -= 1;
            requestRender();
          } else if (!controlsInteracting) {
            dampingFramesRemaining = 0;
          }
        }

        function requestRender() {
          if (destroyed || document.hidden || !renderer || scheduledRender !== 0) return;
          scheduledRender = window.requestAnimationFrame(renderFrame);
        }

        const handleControlsStart = () => {
          controlsInteracting = true;
          dampingFramesRemaining = 0;
        };
        const handleControlsEnd = () => {
          controlsInteracting = false;
          dampingFramesRemaining = dampingFrameLimit;
          requestRender();
        };

        const handleVisibilityChange = () => {
          if (document.hidden) {
            if (scheduledRender !== 0) window.cancelAnimationFrame(scheduledRender);
            scheduledRender = 0;
            previousFrameTime = 0;
          } else {
            requestRender();
          }
        };

        const handleControlsChange = () => {
          // Keep the studio reflections aligned with the viewing direction. The
          // camera-relative key/fill/rim lights move with the camera as well.
          scene.environmentRotation.copy(camera.rotation);
          // OrbitControls also emits change events from update(); do not let a render
          // schedule its own successor. Real user changes still invalidate the view.
          if (!renderingFrame) requestRender();
        };

        controls.addEventListener('change', handleControlsChange);
        controls.addEventListener('start', handleControlsStart);
        controls.addEventListener('end', handleControlsEnd);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        invalidateRender = requestRender;
        requestRender();
        isReady = true;

        teardown = () => {
          startupModelController?.abort();
          startupModelController = undefined;
          if (scheduledRender !== 0) window.cancelAnimationFrame(scheduledRender);
          scheduledRender = 0;
          invalidateRender = undefined;
          document.removeEventListener('visibilitychange', handleVisibilityChange);
          controls.removeEventListener('change', handleControlsChange);
          controls.removeEventListener('start', handleControlsStart);
          controls.removeEventListener('end', handleControlsEnd);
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
            disposeThreeObject(activeObject, threeRuntime!);
            activeObject = undefined;
            modelBaseOrientation = undefined;
            modelOrientationOpen = false;
          }
          if (cadAnnotations) {
            scene.remove(cadAnnotations);
            disposeThreeObject(cadAnnotations, threeRuntime!);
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
      startupModelController?.abort();
      startupModelController = undefined;
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleFullscreenKeydown);
      document.removeEventListener('pointerdown', handleAppearancePointerDown);
      systemColorScheme.removeEventListener('change', handleSystemColorSchemeChange);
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

  function updateFloorGrid(bounds: THREE.Box3, maxDimension: number) {
    if (!threeRuntime || !floorGrid) return;

    const { size, divisions } = getFloorGridDimensions(maxDimension);
    const nextGrid = new threeRuntime.GridHelper(size, divisions, 0x92b8c5, 0x587888);
    nextGrid.position.y = getGroundGridY(bounds.min.y, maxDimension);
    const nextMaterials = Array.isArray(nextGrid.material) ? nextGrid.material : [nextGrid.material];
    for (const material of nextMaterials) {
      material.transparent = true;
      material.opacity = 0.74;
      material.depthWrite = false;
    }

    const previousGrid = floorGrid;
    scene.remove(previousGrid);
    previousGrid.geometry.dispose();
    const previousMaterials = Array.isArray(previousGrid.material)
      ? previousGrid.material
      : [previousGrid.material];
    for (const material of previousMaterials) material.dispose();

    floorGrid = nextGrid;
    scene.add(nextGrid);
  }

  function frameObject(object: THREE.Object3D, framingFactor = 0.78) {
    if (!threeRuntime) return;
    const box = new threeRuntime.Box3().setFromObject(object);
    const size = box.getSize(new threeRuntime.Vector3());
    const center = box.getCenter(new threeRuntime.Vector3());
    object.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    // The wrapped bangle is intentionally upright. Give this tall circular
    // presentation extra breathing room so its full silhouette stays visible
    // in the compact mobile viewer without changing other models' framing.
    const halfHeight = maxDim * framingFactor;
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
    updateFloorGrid(groundedBounds, maxDim);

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
    invalidateRender?.();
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
    invalidateRender?.();
  }

  async function selectSampleModel() {
    if (!threeRuntime || !inspectModelFn || !controls) return;

    startupModelController?.abort();
    const controller = new AbortController();
    startupModelController = controller;
    starterDesignLoading = true;
    clearMeasurement();
    setSectionEnabled(false);
    measureMode = false;
    controls.enabled = true;
    if (activeObject) {
      scene.remove(activeObject);
      disposeThreeObject(activeObject, threeRuntime);
      activeObject = undefined;
      modelBaseOrientation = undefined;
      modelOrientationOpen = false;
    }
    if (cadAnnotations) {
      scene.remove(cadAnnotations);
      disposeThreeObject(cadAnnotations, threeRuntime);
      cadAnnotations = undefined;
    }

    bangleWireframe = undefined;
    technicalView = false;
    hasCadTools = false;
    selectedDesign = 'sample';
    selectedName = 'Loading wristwatch…';
    fileName = '';
    error = '';
    notice = '';
    measurementUnit = 'mm';
    modelStats = null;
    modelParts = [];
    modelDimensionNote = 'Loading the bundled CC0 gold wristwatch model.';
    dimensionAxisLabels = ['Width · mm', 'Height · mm', 'Depth · mm'];

    try {
      const modelUrl = `${import.meta.env.BASE_URL}models/wristwatch.glb`;
      const response = await fetch(modelUrl, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`The bundled wristwatch model could not be loaded (HTTP ${response.status}).`);
      }

      const buffer = await response.arrayBuffer();
      if (controller.signal.aborted || workspaceDestroyed) return;

      const importModule = await ensureModelImporter();
      if (controller.signal.aborted || workspaceDestroyed) return;
      const modelFile = new File([buffer], 'wristwatch.glb', { type: 'model/gltf-binary' });
      const wristwatch = await importModule.loadModelFile(modelFile, {
        signal: controller.signal
      });
      if (controller.signal.aborted || workspaceDestroyed) {
        disposeThreeObject(wristwatch, threeRuntime);
        return;
      }

      // Normalize the source axes, then apply the reference-approved local
      // X +90° correction. This is the canonical startup/reset pose shown in
      // the correct reference image, not a camera rotation.
      const sourceBounds = new threeRuntime.Box3().setFromObject(wristwatch);
      const sourceCenter = sourceBounds.getCenter(new threeRuntime.Vector3());
      wristwatch.position.sub(sourceCenter);
      orientWristwatchForViewer(wristwatch);
      wristwatch.name = 'Grab3D Gold Wristwatch · CC0';
      activeObject = wristwatch;
      rememberModelOrientation(wristwatch);
      scene.add(wristwatch);
      cadAnnotations = undefined;
      selectedName = 'Gold Wristwatch';
      modelDimensionNote = 'CC0 1.0 model by Grab3D. Gold wristwatch with a blue dial, applied gold indices, domed crystal, stitched caramel leather strap and three separate hands, displayed on a velvet pillow. Approximate overall size: 80 × 62 × 47 mm; illustrative model, not manufacturing CAD.';
      dimensionAxisLabels = ['Width · mm', 'Height · mm', 'Depth · mm'];
      modelStats = inspectModelFn(wristwatch);
      refreshModelParts(wristwatch);
      frameObject(wristwatch);
    } catch (cause) {
      if (!workspaceDestroyed && !controller.signal.aborted) {
        selectedName = 'Wristwatch unavailable';
        modelDimensionNote = 'The bundled startup model could not be loaded. Choose one of the built-in bangle designs or import a model.';
        error = cause instanceof Error
          ? cause.message
          : 'The bundled wristwatch model could not be loaded.';
      }
    } finally {
      if (startupModelController === controller) startupModelController = undefined;
      if (!workspaceDestroyed) starterDesignLoading = false;
    }
  }

  async function selectStarterDesign(design: 'plain-bangle' | 'wrapped-gold-bangle') {
    if (!isReady || !threeRuntime || !inspectModelFn || !controls || starterDesignLoading) return;

    starterDesignLoading = true;
    error = '';
    try {
      await ensureStarterDesignModules();
    } catch (cause) {
      if (!workspaceDestroyed) {
        error = cause instanceof Error
          ? cause.message
          : 'The optional sample design could not be loaded. Try again.';
      }
      starterDesignLoading = false;
      return;
    }

    starterDesignLoading = false;
    if (
      workspaceDestroyed ||
      !threeRuntime ||
      !inspectModelFn ||
      !createBanglePreviewFn ||
      !createBangleWireframeFn ||
      !createCadAnnotationsFn ||
      !createWrappedBangleFn ||
      !createWrappedBangleWireframeFn ||
      !controls
    ) return;

    clearMeasurement();
    setSectionEnabled(false);
    measureMode = false;
    controls.enabled = true;
    if (activeObject) {
      scene.remove(activeObject);
      disposeThreeObject(activeObject, threeRuntime!);
      activeObject = undefined;
      modelBaseOrientation = undefined;
      modelOrientationOpen = false;
    }
    if (cadAnnotations) {
      scene.remove(cadAnnotations);
      disposeThreeObject(cadAnnotations, threeRuntime!);
      cadAnnotations = undefined;
    }

    technicalView = false;
    hasCadTools = true;
    selectedDesign = design;
    fileName = '';
    error = '';
    notice = '';

    let nextObject: THREE.Object3D;
    if (design === 'plain-bangle') {
      const bangle = createBanglePreviewFn();
      nextObject = bangle;
      bangleWireframe = createBangleWireframeFn(bangle);
      cadAnnotations = createCadAnnotationsFn();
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
      bangleWireframe = createWrappedBangleWireframeFn(wrappedBangle);
      selectedName = 'Wrapped Gold Bangle';
      measurementUnit = 'source';
      modelDimensionNote = 'Visual reconstruction from the reference photograph: one upright circular gold bangle with four clusters of three raised wrap strands. The model rests on the studio floor and opens in a steady near-front three-quarter view. No physical measurements were supplied, so dimensions are illustrative model units only.';
      dimensionAxisLabels = ['Outer X · model', 'Outer Y · model', 'Depth Z · model'];
    }

    activeObject = nextObject;
    rememberModelOrientation(nextObject);
    scene.add(nextObject);
    if (cadAnnotations) scene.add(cadAnnotations);
    modelStats = inspectModelFn(nextObject);
    refreshModelParts(nextObject);
    frameObject(nextObject, design === 'wrapped-gold-bangle' ? 1.5 : 0.78);

    // On narrow screens the sample selector sits below the viewer. Bring the
    // rendered model back into view after selection so the result is not left
    // hidden above the sticky header.
    if (window.matchMedia('(max-width: 640px)').matches) {
      const viewerCard = viewport.closest<HTMLElement>('.meshspace-viewer-card');
      if (viewerCard) {
        const stickyHeader = document.querySelector<HTMLElement>('.meshspace-header');
        const headerHeight = stickyHeader?.getBoundingClientRect().height ?? 64;
        const top = viewerCard.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        });
      }
    }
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
    invalidateRender?.();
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
    invalidateRender?.();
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
    invalidateRender?.();
  }

  function toggleMeasureMode() {
    measureMode = !measureMode;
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
    invalidateRender?.();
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
    invalidateRender?.();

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
    invalidateRender?.();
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
      disposeThreeObject(measurementGroup, threeRuntime!);
      measurementGroup = undefined;
    }
    measurementPoints = [];
    measurementResult = null;
    measurePrompt = measureMode
      ? measurementType === 'distance'
        ? 'Tap a point on the model to set the first endpoint.'
        : 'Tap point A to begin the three-point angle.'
      : 'Enable Measure, then pick points on the model.';
    invalidateRender?.();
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
    invalidateRender?.();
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
        disposeThreeObject(sectionPlaneHelper, threeRuntime!);
        sectionPlaneHelper = undefined;
      }
      sectionEnabled = false;
    }
    invalidateRender?.();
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
    libraryLoading = true;
    libraryError = '';
    try {
      modelLibrary ??= createModelLibrary();
      savedModels = await modelLibrary.list();
      storageAvailable = true;
    } catch (cause) {
      storageAvailable = false;
      libraryError = cause instanceof Error ? cause.message : 'Local storage is unavailable in this browser.';
    } finally {
      libraryLoading = false;
    }
  }

  async function ensureModelImporter() {
    if (!modelImporterPromise) {
      modelImporterPromise = import('../lib/models/import')
        .then((module) => {
          return module;
        })
        .catch((cause) => {
          modelImporterPromise = undefined;
          throw cause;
        });
    }
    return modelImporterPromise;
  }

  async function ensureStarterDesignModules() {
    if (
      createBanglePreviewFn &&
      createBangleWireframeFn &&
      createCadAnnotationsFn &&
      createWrappedBangleFn &&
      createWrappedBangleWireframeFn
    ) return;

    if (!starterDesignModulesPromise) {
      starterDesignModulesPromise = Promise.all([
        import('../lib/models/bangle'),
        import('../lib/models/twin-gold-hoops')
      ]).then(([bangleModule, twinHoopModule]) => {
        createBanglePreviewFn = bangleModule.createBanglePreview;
        createBangleWireframeFn = bangleModule.createBangleWireframe;
        createCadAnnotationsFn = bangleModule.createBangleCadAnnotations;
        createWrappedBangleFn = twinHoopModule.createWrappedGoldBangle;
        createWrappedBangleWireframeFn = twinHoopModule.createWrappedGoldBangleWireframe;
      }).catch((cause) => {
        starterDesignModulesPromise = undefined;
        throw cause;
      });
    }
    await starterDesignModulesPromise;
  }

  async function loadFile(
    file: File,
    saveToLibrary = true,
    displayName = file.name
  ) {
    if (workspaceDestroyed) return;
    error = '';
    notice = '';
    if (!isReady || !inspectModelFn) {
      error = 'The 3D viewer is still preparing. Try importing again in a moment.';
      return;
    }

    startupModelController?.abort();
    startupModelController = undefined;
    starterDesignLoading = false;
    activeImportController?.abort();
    const controller = new AbortController();
    activeImportController = controller;
    const importId = ++importSequence;
    isImporting = true;
    importStatus = 'Preparing import…';

    try {
      const importModule = await ensureModelImporter();
      if (workspaceDestroyed || controller.signal.aborted || importId !== importSequence) return;

      const object = await importModule.loadModelFile(file, {
        signal: controller.signal,
        onProgress: (progress: ImportProgress) => {
          if (!workspaceDestroyed && importId === importSequence) importStatus = progress.message;
        }
      });

      if (workspaceDestroyed || controller.signal.aborted || importId !== importSequence) {
        disposeThreeObject(object, threeRuntime!);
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
        rememberModelOrientation(object);
        modelStats = nextStats;
      } catch (cause) {
        scene.remove(object);
        disposeThreeObject(object, threeRuntime!);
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
          disposeThreeObject(previousObject, threeRuntime!);
        } catch {
          notice = 'New model opened, but the previous model resources could not all be released.';
        }
      }

      clearMeasurement();
      setSectionEnabled(false);
      if (cadAnnotations) {
        scene.remove(cadAnnotations);
        disposeThreeObject(cadAnnotations, threeRuntime!);
      }
      cadAnnotations = undefined;
      bangleWireframe = undefined;
      technicalView = false;
      hasCadTools = false;
      selectedDesign = 'custom';
      invalidateRender?.();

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
        notice = 'Opened from your device-local library.';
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

  function cancelImport() {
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

  async function removeSavedModel(id: string): Promise<boolean> {
    error = '';
    try {
      modelLibrary ??= createModelLibrary();
      await modelLibrary.remove(id);
      savedModels = await modelLibrary.list();
      notice = 'Removed from this device.';
      return true;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not remove the saved model.';
      return false;
    }
  }

  function formatDimension(value: number) {
    return Number(value.toFixed(3)).toString();
  }

  function formatCount(value: number) {
    return new Intl.NumberFormat().format(value);
  }

  function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }


  function rememberModelOrientation(object: THREE.Object3D) {
    modelBaseOrientation = object.quaternion.clone();
    modelOrientationStatus = 'Original model orientation.';
    modelOrientationOpen = false;
  }

  function rotateActiveModel(axis: ModelOrientationAxis) {
    if (!activeObject || !modelBaseOrientation) return;
    rotateModelAroundLocalAxis(activeObject, axis);
    // Stop camera auto-rotation so this action changes only the model pose.
    controls.autoRotate = false;
    rotationEnabled = false;
    modelOrientationStatus = `Model rotated +90° around its local ${axis.toUpperCase()} axis. Camera unchanged.`;
    invalidateRender?.();
  }

  function resetActiveModelOrientation() {
    if (!activeObject || !modelBaseOrientation) return;
    restoreModelOrientation(activeObject, modelBaseOrientation);
    controls.autoRotate = false;
    rotationEnabled = false;
    modelOrientationStatus = 'Model orientation restored. Camera unchanged.';
    invalidateRender?.();
  }

  function resetView() {
    if (!activeObject) return;
    frameObject(activeObject, selectedDesign === 'wrapped-gold-bangle' ? 1.5 : 0.78);
  }
  function toggleRotation() {
    rotationEnabled = !rotationEnabled;
    controls.autoRotate = rotationEnabled;
    invalidateRender?.();
  }
  function handleDrop(event: DragEvent) {
    event.preventDefault();
    isDragging = false;
    const file = event.dataTransfer?.files[0];
    if (file) {
      workspacePanel = 'library';
      void loadFile(file);
    }
  }
</script>

<svelte:head>
  <title>MeshSpace — 3D model workspace</title>
</svelte:head>

<div
  class="meshspace-app min-h-screen w-full min-w-0 overflow-x-clip bg-[#101114] text-[#f2f1ed]"
  data-theme={theme}
  data-theme-preference={themePreference}
>
  <a class="meshspace-skip-link" href="#home">Skip to main content</a>
  <header class="meshspace-header flex h-[68px] items-center justify-between border-b border-white/[0.07] px-5 sm:px-8">
    <a href="#home" class="flex items-center gap-3 no-underline text-inherit" aria-label="MeshSpace home">
      <span class="meshspace-brand-icon grid size-9 place-items-center rounded-xl bg-[#b6a4ff] text-[#17151f]"><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3.5 7.2 8.5 5 8.5-5M12 12v10"/></svg></span>
      <span class="meshspace-brand-word text-[17px] font-semibold tracking-[-0.04em]">meshspace</span>
      <span class="meshspace-studio-badge hidden rounded-full border border-white/10 px-2 py-1 text-[10px] font-medium uppercase tracking-[.14em] text-[#aaa6b7] sm:inline">Studio</span>
    </a>
    <div class="meshspace-header-actions flex items-center gap-2">
      <OfflineStatus />
      <div class="meshspace-appearance-control" bind:this={appearanceControl}>
        <button
          bind:this={appearanceButton}
          type="button"
          class="meshspace-theme-toggle"
          onclick={toggleAppearanceMenu}
          aria-label="Choose appearance"
          aria-expanded={appearanceMenuOpen}
          aria-controls="meshspace-appearance-menu"
          title={`Appearance: ${themePreference === 'system' ? 'System' : themePreference === 'light' ? 'Light' : 'Dark'}`}
        >
          {#if themePreference === 'system'}
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>
          {:else if theme === 'light'}
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
          {:else}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z"/></svg>
          {/if}
        </button>
        <div
          id="meshspace-appearance-menu"
          class="meshspace-appearance-menu"
          role="group"
          aria-label="Appearance options"
          hidden={!appearanceMenuOpen}
        >
            <span class="meshspace-appearance-label">Appearance</span>
            <button type="button" class="meshspace-appearance-choice" aria-pressed={themePreference === 'system'} onclick={() => setThemePreference('system')}>
              System
              {#if themePreference === 'system'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>{/if}
            </button>
            <button type="button" class="meshspace-appearance-choice" aria-pressed={themePreference === 'light'} onclick={() => setThemePreference('light')}>
              Light
              {#if themePreference === 'light'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>{/if}
            </button>
            <button type="button" class="meshspace-appearance-choice" aria-pressed={themePreference === 'dark'} onclick={() => setThemePreference('dark')}>
              Dark
              {#if themePreference === 'dark'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>{/if}
            </button>
        </div>
      </div>
      <button type="button" aria-label="Import a model" onclick={() => { workspacePanel = 'library'; fileInput.click(); }} disabled={!isReady} class="meshspace-import-button"><span class="meshspace-import-full">Import model</span><span class="meshspace-import-short">Import</span></button>
    </div>
  </header>

  <main id="home" tabindex="-1" class="meshspace-main mx-auto w-full min-w-0 max-w-[1440px] px-4 pb-8 pt-6 sm:px-8 sm:pt-9">
    <div class="meshspace-intro mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="meshspace-page-title text-2xl font-semibold tracking-[-.055em] sm:text-[32px]">3D model viewer</h1>
      </div>
      <div class="meshspace-local-badge flex items-center gap-3 text-[11px] text-[#96939e]">
        <span class="meshspace-local-dot" aria-hidden="true"></span>
        <span><strong>Private by default</strong><small>Files stay on this device</small></span>
      </div>
    </div>

    <div class="meshspace-global-feedback">
      <ImportFeedback
        importing={isImporting}
        {importStatus}
        {error}
        {notice}
        {storageAvailable}
        onCancelImport={cancelImport}
      />
    </div>

    <section class="meshspace-layout grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div class="meshspace-viewer-card min-w-0 overflow-hidden rounded-[22px] border border-white/[0.09] bg-[#17181d] shadow-[0_24px_80px_#0005]">
        <div class="meshspace-viewer-meta flex h-12 items-center justify-between border-b border-white/[0.07] px-4 sm:px-5">
          <div class="min-w-0">
            <p class="meshspace-viewer-status"><span class="meshspace-viewer-status-dot" aria-hidden="true"></span>{isReady ? 'Viewer ready' : 'Preparing viewer'}</p>
            <h2 class="meshspace-active-model" data-testid="active-model-name" aria-live="polite" aria-atomic="true">{selectedName}</h2>
          </div>
          <span class="meshspace-unit-badge">{measurementUnit === 'source' ? 'Source units' : measurementUnit}</span>
        </div>
        <ViewerCanvas
          bind:viewport
          isDragging={isDragging}
          fullscreenMode={fullscreenMode}
          onDragOver={(event) => { event.preventDefault(); isDragging = true; }}
          onDragLeave={() => (isDragging = false)}
          onDrop={handleDrop}
        >
          <div role="group" aria-label="Camera views" class="meshspace-camera-switcher absolute left-3 top-3 z-20 flex max-w-[calc(100%-24px)] flex-wrap gap-1 rounded-xl border border-white/10 bg-[#101114cc] p-1.5 backdrop-blur-md">
            <button onclick={() => setCameraView('iso')} aria-pressed={viewPreset === 'iso'} class:cad-active={viewPreset === 'iso'} class="cad-control">Iso</button>
            <button onclick={() => setCameraView('top')} aria-pressed={viewPreset === 'top'} class:cad-active={viewPreset === 'top'} class="cad-control">Top</button>
            <button onclick={() => setCameraView('front')} aria-pressed={viewPreset === 'front'} class:cad-active={viewPreset === 'front'} class="cad-control">Front</button>
            <button onclick={() => setCameraView('right')} aria-pressed={viewPreset === 'right'} class:cad-active={viewPreset === 'right'} class="cad-control">Right</button>
          </div>
          <button
            type="button"
            onclick={() => (modelOrientationOpen = !modelOrientationOpen)}
            aria-expanded={modelOrientationOpen}
            aria-controls="model-orientation-controls"
            aria-label="Model orientation"
            title="Rotate the model itself; the camera remains in place"
            class="absolute left-3 top-[128px] z-20 rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50 sm:top-[60px]"
            disabled={!isReady || !activeObject}
          >Orient model</button>
          <ViewerToolbar
            hasCadTools={hasCadTools}
            technicalView={technicalView}
            measureMode={measureMode}
            sectionEnabled={sectionEnabled}
            isReady={isReady}
            fullscreenMode={fullscreenMode}
            onToggleTechnicalView={toggleTechnicalView}
            onToggleMeasureMode={toggleMeasureMode}
            onToggleSection={setSectionEnabled}
            onToggleFullscreen={() => void toggleFullscreen()}
          />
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
                  <MeasurementPanel
                    measureMode={measureMode}
                    measurementResult={measurementResult}
                    measurementType={measurementType}
                    measurementUnit={measurementUnit}
                    measurePrompt={measurePrompt}
                    onMeasurementTypeChange={setMeasurementType}
                    onMeasurementUnitChange={setMeasurementUnit}
                    onClear={clearMeasurement}
                    onToggleMode={toggleMeasureMode}
                  />
                {/if}
                {#if sectionEnabled}
                  <ClippingPanel
                    sectionAxis={sectionAxis}
                    sectionMin={sectionMin}
                    sectionMax={sectionMax}
                    sectionOffset={sectionOffset}
                    measurementUnit={measurementUnit}
                    onAxisChange={setSectionAxis}
                    onOffsetChange={setSectionOffset}
                    onClose={() => setSectionEnabled(false)}
                  />
                {/if}
              </div>
            </div>
          {/if}
          {#if technicalView}
            <div class="absolute left-3 top-[184px] z-20 flex max-w-[calc(100%-24px)] flex-wrap gap-1.5 sm:top-[100px]">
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
          <div
            id="model-orientation-controls"
            role="region"
            aria-label="Model orientation controls"
            hidden={!modelOrientationOpen}
            class="absolute bottom-[64px] right-3 z-30 w-[min(340px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114ed] p-3 shadow-2xl backdrop-blur-xl"
          >
            <p class="text-[10px] font-semibold uppercase tracking-[.16em] text-[#b6a4ff]">Model orientation</p>
            <div role="group" aria-label="Rotate model around local axes" class="mt-2 flex flex-wrap gap-1.5">
              <button type="button" class="cad-control" onclick={() => rotateActiveModel('x')} disabled={!isReady || !activeObject} aria-label="Rotate model around local X axis by 90 degrees" title="Rotate the model around its own X axis">X +90°</button>
              <button type="button" class="cad-control" onclick={() => rotateActiveModel('y')} disabled={!isReady || !activeObject} aria-label="Rotate model around local Y axis by 90 degrees" title="Rotate the model around its own Y axis">Y +90°</button>
              <button type="button" class="cad-control" onclick={() => rotateActiveModel('z')} disabled={!isReady || !activeObject} aria-label="Rotate model around local Z axis by 90 degrees" title="Rotate the model around its own Z axis">Z +90°</button>
              <button type="button" class="cad-control" onclick={resetActiveModelOrientation} disabled={!isReady || !activeObject || !modelBaseOrientation}>Reset orientation</button>
            </div>
            <p role="status" aria-live="polite" class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{modelOrientationStatus}</p>
          </div>
          {#if !isReady}<div class="absolute inset-0 grid place-items-center text-sm text-[#aaa6b7]">Preparing 3D view…</div>{/if}
          {#if isDragging}<div class="pointer-events-none absolute inset-4 z-10 grid place-items-center rounded-2xl border-2 border-dashed border-[#c0b1ff] bg-[#b6a4ff18] text-sm font-semibold text-[#e0d8ff]">Drop your model to open</div>{/if}
          {#if !measureMode && !measurementResult && !sectionEnabled}
            <div class="meshspace-orbit-hint pointer-events-none absolute bottom-4 left-4 rounded-full border border-white/10 bg-[#101114bb] px-3 py-2 text-[10px] text-[#aaa6b7] backdrop-blur">Drag to orbit · Pinch or scroll to zoom</div>
          {/if}
          <div class="meshspace-viewer-actions absolute bottom-4 right-4 flex gap-2">
            <button onclick={toggleRotation} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady || measureMode}>{rotationEnabled ? 'Pause rotation' : 'Auto rotate'}</button>
            <button onclick={resetView} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady}>Reset view</button>
            <button onclick={captureViewport} class="rounded-full border border-white/10 bg-[#25252dcc] px-3 py-2 text-[11px] text-white transition hover:bg-[#383744] disabled:cursor-not-allowed disabled:opacity-50" disabled={!isReady} title="Export viewport as PNG">Export image</button>
          </div>
        </ViewerCanvas>
        <div class="meshspace-viewer-footer flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 sm:px-5">
          <span class="text-[11px] text-[#aaa6b7]">Viewer canvas <span class="px-1.5 text-white/20">/</span> {measureMode ? 'Measurement mode' : 'Orbit controls enabled'}</span>
          <span class="text-[11px] text-[#aaa6b7]">GLB · GLTF · OBJ · STL</span>
        </div>
      </div>

      <aside class="meshspace-sidebar flex w-full min-w-0 flex-col gap-4">
        <nav class="meshspace-panel-nav" aria-label="Workspace panels">
          <button type="button" aria-pressed={workspacePanel === 'explore'} onclick={() => (workspacePanel = 'explore')}>Explore</button>
          <button type="button" aria-pressed={workspacePanel === 'library'} onclick={() => (workspacePanel = 'library')}>My models</button>
          <button type="button" aria-pressed={workspacePanel === 'inspect'} onclick={() => (workspacePanel = 'inspect')}>Inspect</button>
        </nav>
        <div class="meshspace-panel-content">
          {#if workspacePanel === 'explore'}
            <div class="meshspace-panel-stack">

        <section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-labelledby="sample-designs-heading">
          <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Built-in examples</p>
          <h2 id="sample-designs-heading" class="mt-2 text-lg font-semibold tracking-[-.04em]">Sample designs</h2>
          {#if starterDesignLoading}
            <p class="mt-3 text-[11px] text-[#aaa6b7]" role="status" aria-live="polite">Loading built-in model…</p>
          {/if}
          <div class="mt-4 space-y-2">
            <button disabled={starterDesignLoading} aria-busy={starterDesignLoading} onclick={() => void selectStarterDesign('plain-bangle')} aria-pressed={selectedDesign === 'plain-bangle'} class="design-option" class:design-selected={selectedDesign === 'plain-bangle'}>
              <span class="design-icon">○</span>
              <span class="min-w-0 flex-1">
                <span class="block text-xs font-semibold text-[#e8e5ef]">Plain Gold Bangle</span>
                <span class="mt-1 block text-[10px] text-[#aaa6b7]">Single smooth circular hoop</span>
              </span>
              {#if selectedDesign === 'plain-bangle'}<span class="text-[10px] text-[#c0b1ff]">Selected</span>{/if}
            </button>
            <button disabled={starterDesignLoading} aria-busy={starterDesignLoading} onclick={() => void selectStarterDesign('wrapped-gold-bangle')} aria-pressed={selectedDesign === 'wrapped-gold-bangle'} class="design-option" class:design-selected={selectedDesign === 'wrapped-gold-bangle'}>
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
        </section>

            </div>
          {:else if workspacePanel === 'library'}
            <div class="meshspace-panel-stack">
        <PersonalModelLibrary
          savedModels={savedModels}
          ready={isReady}
          loading={libraryLoading}
          storageAvailable={storageAvailable}
          storageError={libraryError}
          fileName={fileName}
          formatBytes={formatBytes}
          onImportRequest={() => fileInput.click()}
          onOpenSavedModel={(id) => openSavedModel(id)}
          onRemoveSavedModel={(id) => removeSavedModel(id)}
        />

            </div>
          {:else}
            <div class="meshspace-panel-stack">
        <ModelInspector
          {modelStats}
          {modelParts}
          {modelDimensionNote}
          {dimensionAxisLabels}
          {partSearch}
          {formatDimension}
          {formatCount}
          onPartSearchChange={(value) => (partSearch = value)}
          onTogglePart={toggleModelPart}
          onSetAllPartsVisible={setAllModelPartsVisible}
        />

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
              {#if !modelStats}
                <section class="meshspace-empty-inspector">
                  <p class="meshspace-empty-eyebrow">MODEL INSPECTOR</p>
                  <h2>Nothing to inspect yet</h2>
                  <p>Choose a model to inspect.</p>
                  <button type="button" onclick={() => (workspacePanel = 'explore')}>Browse sample designs</button>
                </section>
              {/if}
            </div>
          {/if}
        </div>
        <input
          bind:this={fileInput}
          class="hidden"
          type="file"
          accept=".glb,.gltf,.obj,.stl,.step,.stp"
          onchange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void loadFile(file);
            event.currentTarget.value = '';
          }}
        />

      </aside>
    </section>
    <footer class="meshspace-footer mt-8 flex flex-wrap justify-between gap-2 text-[10px] text-[#aaa6b7]"><span>MeshSpace</span><span>GLB · GLTF · OBJ · STL · Processed locally in your browser</span></footer>
  </main>
</div>

<style>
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
  .cad-measure { display: inline-flex; align-items: center; gap: 0.42rem; border: 1px solid #ffffff20; border-radius: 999px; padding: 0.45rem 0.7rem; background: #101114dc; color: #d7d4de; font-size: 10px; letter-spacing: .04em; backdrop-filter: blur(10px); }
  .cad-measure strong { color: #fff; font-variant-numeric: tabular-nums; }
  .measure-outer { border-color: #a9c7ff75; }
  .measure-inner { border-color: #8de2c075; }
  .measure-section { border-color: #f0cb7875; }
</style>