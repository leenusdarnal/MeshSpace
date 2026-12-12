# MeshSpace — Better Design whole-app audit

**Coverage:** 1 route found (`/`), 1 route source-reviewed; 0 rendered screens measured. Source-derived findings: 0 critical, 4 serious, 6 moderate, 3 minor. One rendered-copy tool check returned 3 serious and 2 minor findings; its “fields” finding over-counts controls that are not simultaneously present, so it is recorded as a usability concern rather than a confirmed defect. No production changes were made.

## Executive assessment

MeshSpace already has a distinctive dark 3D workbench, a real Three.js viewport, local model persistence, measurement/clipping tools, PWA status and a useful set of browser controls. The strongest opportunity is to make the product feel like a **general-purpose 3D inspection tool**, not a jewellery-specific demo, and to reduce the UI density around the canvas.

The audit reviewed the only route, `src/routes/+page.svelte`, including its conditional model states and the separate `OfflineStatus.svelte` component. There are no additional Svelte routes in `src/routes`. The feature map generated during the audit currently contains only a home route and does not map the offline/install component or the detailed interaction states.

## Serious findings

### 1. Product identity and first-run content are too jewellery-specific
**Type:** Derived  
**Evidence:** `src/routes/+page.svelte` lines 53–74, 180–190 and 1018–1140; `docs/PROJECT-BRIEF.md`; `AGENTS.md`.  
**Principle:** Product brief/architecture constraint: MeshSpace is general-purpose and model-agnostic.  
**Finding:** The page initializes with the Wrapped Gold Bangle and exposes bangle-only starter design cards, CAD guides and fixed jewellery details as prominent content.  
**Recommendation:** Make the first-run view a neutral workspace with an obvious import action and a neutral sample model; move jewellery examples to a clearly named sample gallery and show their special details only when that sample is selected.

### 2. Measurement, clipping and model controls are crowded over the viewport
**Type:** Derived  
**Evidence:** `src/routes/+page.svelte` lines 920–1008.  
**Principle:** `rule/one-primary-task-per-view`; Better Design comprehension check, focus-test serious finding.  
**Finding:** Camera presets, CAD, Measure, Clip and fullscreen controls share the top edges of the canvas; measurement and clipping panels can open over the same viewport region and compete for space.  
**Recommendation:** Keep camera and one primary tool action visible, place secondary tools in a compact toolbar/popover, and ensure measurement/clipping panels occupy distinct, predictable positions on narrow screens.

### 3. Mobile layout has not been visually measured across target widths
**Type:** Derived / not measured  
**Evidence:** The source uses a 260px side column at `lg`, a viewport height of 52vh/62vh with a 340px minimum, and multiple absolute-positioned overlays; `src/routes/+page.svelte` lines 916–928 and 928–1010. The PR #12 CI tests a 390px viewport for overflow, but does not replace a visual geometry review.  
**Principle:** spacing and responsive review requirements; 3D-scene rules list visual scene/responsive behavior as a coverage gap.  
**Finding:** At small viewports, several overlays have fixed top/bottom offsets and can overlap as the measurement and clipping panels appear. This is a credible risk, not a measured defect.  
**Recommendation:** Review 390px, 768px, 1440px and 1728px screenshots with each open state; on phones, turn the tool panels into a single bottom sheet or compact collapsible tool tray.

### 4. Source-file limit does not protect decoded geometry and GPU memory
**Type:** Derived  
**Evidence:** `src/lib/models/import.ts` validates empty files, supported extension and an 80 MB source-file limit before parsing; `src/lib/models/inspect.ts` counts vertices and triangles only after parsing. `docs/THREAT-MODEL.md` already identifies this residual risk.  
**Principle:** Product security/robustness finding; not a Better Design visual rule.  
**Finding:** A compressed file below 80 MB can expand into excessive geometry or texture memory before the application can inspect it.  
**Recommendation:** Implement format-level decoded-resource budgets, maximum geometry/texture limits, cancellable worker parsing and recovery that preserves the currently loaded model.

## Moderate findings

### 5. The workspace repeats instructions that the controls already imply
**Type:** Derived + copy check  
**Evidence:** `src/routes/+page.svelte` lines 1025–1030, 1042–1045 and 1128–1134.  
**Principles:** `rule/no-walls-of-text`, `rule/no-hint-repeating-control`, `rule/no-ceremonial-copy`.  
**Finding:** Quick tips repeat the orbit/zoom instructions already displayed on the canvas; starter-design explanatory text and additional footer/tagline copy add limited new information.  
**Recommendation:** Keep one short control hint near the canvas and remove the repeated quick-tips block; retain privacy/storage language only where it helps a person decide whether to save/import.

### 6. The main workspace has one component doing too many jobs
**Type:** Derived  
**Evidence:** `src/routes/+page.svelte` is about 1,200 lines and contains the Three.js runtime, file loading, local library, measurements, clipping, fullscreen, starter designs and nearly all view markup.  
**Principle:** UX maintainability observation; there is no specific Better Design rule for Svelte component file length.  
**Finding:** The route couples scene lifecycle, business state and view rendering, which makes future QA and regressions harder to localize.  
**Recommendation:** Gradually extract `ViewerCanvas`, `ViewerToolbar`, `MeasurementPanel`, `ClippingPanel`, `ModelLibrary` and `ModelInspector` without changing behavior in the first extraction pass.

### 7. Import processing has no user-visible progress or cancellation
**Type:** Inferred from source; running behavior not tested  
**Evidence:** `loadFile()` awaits `loadModelFileFn(file)` and then saves/indexes the model; no progress or cancellation state is surfaced in the visible UI (`src/routes/+page.svelte` lines 750–808).  
**Principle:** File upload/drag-and-drop is listed as a Better Design coverage gap.  
**Finding:** Larger models can appear to leave the import action unresponsive, and the person has no way to cancel a long parse.  
**Recommendation:** Add clear stages (reading, validating, parsing, adding to viewer, saving), a cancel action when parsing is moved to a worker, and actionable error recovery.

### 8. Small control sizes need rendered verification
**Type:** Derived / not measured  
**Evidence:** Canvas toolbar buttons use `.cad-control { min-height: 34px }`; panel controls use `min-h-8`, and several labels use 9–11px type (`src/routes/+page.svelte` lines 1185–1192 and 930–1009).  
**Principle:** `rule/touch-target-min-44px`.  
**Finding:** Several touch controls are below the 44px recommended target in their source styling. Some may gain effective space from padding or layout, but this was not measured.  
**Recommendation:** Increase frequently used mobile actions to at least 44px hit areas, with compact desktop styling preserved.

### 9. File picking and drag-and-drop need a unified accessible path
**Type:** Derived  
**Evidence:** File picker is a visually hidden input activated from two buttons, while dropping is wired to the viewport region (`src/routes/+page.svelte` lines 862–875, 903–905 and 1056–1058).  
**Principles:** file upload is a coverage gap; `rule/native-element-first` and keyboard access rules.  
**Finding:** The source shows a keyboard-accessible Import button, but the drop target itself has no explicit keyboard action (which is acceptable only if the visible import action remains a complete alternative). Error, loading and success states should be exercised together.  
**Recommendation:** Keep Import as the explicit keyboard/touch alternative, label supported formats and size limit next to it, and provide the same validation feedback for picker and drop paths.

### 10. Iconography mixes SVG with text glyphs
**Type:** Derived  
**Evidence:** Toolbar and panel actions contain glyph characters such as `＋`, `⤢`, `⛶`, `✕`, `↻`, `⌖`, `↧`, and `◇`; `src/routes/+page.svelte` lines 875–876 and 1048–1118.  
**Principle:** `rule/icon-not-text-glyph`.  
**Finding:** Text glyph rendering varies between operating systems and fonts, creating inconsistent icon weight and optical alignment.  
**Recommendation:** Select one outline icon family and replace icon-only/action glyphs with real SVG icons; preserve visible text labels for primary actions.

## Minor findings

### 11. Technical terminology is not always explained at first use
**Type:** Better Design copy check  
**Evidence:** labels include CAD, clipping, source units and PNG in the visible workspace.  
**Principle:** Better Design comprehension check.  
**Finding:** The copy check identified an unfamiliar acronym; “PNG” was not expanded.  
**Recommendation:** Use “Export image” as the visible action and describe PNG in the format detail/tooltip, rather than making the acronym the button label.

### 12. The top-level heading changes to the active model name
**Type:** Derived  
**Evidence:** `<h1>{selectedName}</h1>` and document title follows the current model (`src/routes/+page.svelte` lines 889–891).  
**Principle:** `rule/one-visible-page-title` is not necessarily violated, but it weakens stable orientation.  
**Finding:** When a user changes or imports a model, the page identity changes from a tool/workspace to a file name.  
**Recommendation:** Keep “MeshSpace” or “3D Viewer” as the page heading and use the model name as a secondary, clearly associated heading.

### 13. Canvas motion and rendering need device-level profiling
**Type:** Not measured  
**Evidence:** Renderer caps pixel ratio at 1.75 and starts an animation loop for the canvas; `src/routes/+page.svelte` lines 125–175.  
**Principle:** `rule/animation-holds-frame-budget` and 3D-scene coverage gap.  
**Finding:** The source starts a Three.js render loop for the lifetime of the mounted page. The actual frame rate, thermal cost and offscreen behavior were not measured.  
**Recommendation:** Profile representative GLB/OBJ/STL models on a mid-range phone, pause rendering when the canvas is not visible or the page is backgrounded, and record frame-time and draw-call budgets before optimizing.

## Suggested implementation roadmap

The authoritative, reconciled phase status and execution sequence now live in [`docs/ROADMAP.md`](../docs/ROADMAP.md). The implementation order is dependency-driven:

1. Phase 8A — finish import resource safety and recovery.
2. Phase 9A — define/validate the curated `static/models/` catalog and add licensed starter assets.
3. Phase 9B — build separate Preset Models and My Models experiences.
4. Phase 9C — add explicit offline caching for selected presets.
5. Phase 10A — redesign the responsive workspace and mobile tool sheet.
6. Phase 10B — extract route components in small behavior-preserving changes.
7. Phase 10C — complete physical-device, accessibility, performance and deployment acceptance.

STEP/IGES and extra glTF decoders remain deferred until licensing, bundle-size, mobile memory and fixture-based QA gates are met. Do not begin preset UI before the importer/resource contract and catalog schema are stable. Personal uploads must remain local; adding a public preset always goes through a reviewed GitHub pull request.

## Checks and coverage boundaries

- **Route found:** `/` only.
- **Source checked:** `src/routes/+page.svelte`, `src/app.css`, `src/routes/+layout.svelte`, `src/lib/components/OfflineStatus.svelte`, `src/lib/models/import.ts`, `src/lib/models/inspect.ts`, `src/lib/models/library.ts`, measurement and viewer-layout modules, project brief, architecture, roadmap and threat model.
- **Better Design copy check:** ran on the main workspace text. Returned 3 serious and 2 minor flags; two of the serious flags require interpretation because tool panels are conditional and do not all appear simultaneously.
- **Better Design UI and UX principles:** reviewed for layout/motion and workspace navigation/errors.
- **Better Design review rules:** accessibility, visual design, content, animation and coverage gaps reviewed as source guidance; this is not an automated source linter verdict.
- **Spacing capture:** called but not measured. It returned a capture script; no running page/browser capture was available in this audit session.
- **Rendered screenshots:** not reviewed at 390, 1440 or 1728 widths.
- **Playwright/axe:** PR #12 CI results are separate acceptance evidence; CI reported 7 passed and 1 intentionally skipped on the latest successful run, but that does not replace screenshot/layout review.
- **Physical device:** no live iOS/Android device screenshot or screen-reader session was available.
- **Other screens:** no additional routes exist in the inspected route tree; conditional UI states listed above were reviewed from source, not each individually rendered.
- **Design-system component reuse:** no installed component-kit directory exists beyond the single OfflineStatus component. Native HTML controls are used.
- **Three.js scene:** Better Design identifies 3D scene quality/performance as a coverage gap in its review rubric. Its Three.js guide was used for advice, but no FPS/frame trace or model camera-angle review was captured.

## Design direction

Keep the existing dark studio look, but make it more product-agnostic and tool-focused:

- Canvas owns most of the first view.
- Model controls are grouped into a calm, consistent toolbar.
- Inspector and library are secondary and collapsible.
- Mobile uses a compact bottom tool sheet rather than multiple overlays.
- One consistent icon family, one spacing scale, stronger 44px mobile hit areas.
- Sample models are presented as optional examples, not the product identity.

Better Design did not return a matching catalog design system for the existing workspace; its guidance was to preserve the screen's current design rather than introduce a new catalog theme.
