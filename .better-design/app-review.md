# MeshSpace — Current whole-app UI/UX review

**Date:** 1 January 2027  
**Live site:** https://leenusdarnal.github.io/MeshSpace/  
**Scope:** Current sample-only product after PR #97. One route (`/`), three workspace panels (Explore, My models, Inspect), viewer toolbar, personal library, geometry inspector, measurement, clipping, import, theme and offline states inventoried.

**Evidence summary:** 0 confirmed critical, 0 open serious, 1 moderate and 1 unverified finding. The initial copy and mobile-tool-sheet findings have implementation fixes; the live visual retest remains pending.

## Executive assessment

The product's job is clear: a private, lightweight 3D model workspace. The existing dark viewer, restrained violet accent and three-panel structure should be retained. The public preset catalogue remains removed; the only built-in designs are the neutral starter and the two bangle samples. Personal imports remain local.

The earlier mobile capture appeared inconsistent with the current neutral-sample implementation. The screenshot alone cannot establish whether this was caused by stale application assets, incomplete capture or renderer/material behavior. The implementation adds an automated check for a working WebGL2 canvas and the starter geometry's expected mesh statistics. A fresh rendered visual review is still required before closing this finding.

## Findings

### Unverified — Initial sample appearance needs a fresh rendered check
**Evidence:** An earlier mobile screenshot appeared inconsistent with the neutral sample described by the current route source. The screenshot alone cannot establish whether the cause was a stale application/service-worker asset, an incomplete capture, or a renderer/material issue. No visual defect is classified as critical until the live-rendered state is reviewed.  
**Screen/file:** `/`, `src/routes/+page.svelte`.  
**Next check:** Inspect a fresh live render at mobile and desktop sizes after the implementation PR deploys.

### Resolved — Repeated explanatory copy competed with the workspace
**Evidence:** The initial Better Design comprehension check found redundant explanatory prose around the sample selector, library empty state and inspector empty state. The latest re-check returned **Pass: zero blocking copy findings** after the supporting copy was shortened and the storage caveat moved into a collapsed disclosure.  
**Screen/file:** `/`, `src/routes/+page.svelte`, `src/lib/components/PersonalModelLibrary.svelte`.  
**Implementation:** Removed the redundant sample prompt and empty-library instruction, shortened the inspector prompt, simplified the library heading, and retained the privacy and backup caveat in the `Storage details` disclosure.

### Resolved — Empty-library title lacked light-theme contrast
**Evidence:** The first CI browser run measured the new “No saved models yet.” title at 1.43:1 in light theme, below the 4.5:1 text requirement.  
**Implementation:** Replaced the un-mapped foreground with the existing theme-aware `text-[#e8e5ef]` token; the light theme maps it to a dark foreground. CI retest is pending.

### Moderate — Mobile viewer tool sheet obscures too much of the canvas when activated
**Evidence:** Source review showed that activating Measure or Clip automatically expanded the bottom tool sheet. This could obscure the model before a user asked to reveal the configuration panel.  
**Screen/file:** `/`, `src/routes/+page.svelte`.  
**Implementation:** The mobile tool sheet now starts collapsed; its visible header still identifies active tools and provides a 44px Expand tools control. Desktop tool panels remain visible as before. The Playwright regression test checks the collapsed default and keyboard expansion. Live viewport review remains pending.

## Design and UX guidance

- Keep the viewport as the dominant surface and make the current model/sample identity clear.
- Preserve the three existing workspace destinations: Explore, My models and Inspect.
- Keep the primary import action easy to find; keep less-used controls quieter.
- Retain 44px-class touch targets, visible keyboard focus and accessible names for icon-only controls.
- Preserve local-only model storage and the existing offline boundary.
- Do not add a catalogue, categories, filters, extra dashboard cards or new navigation.
- No runtime dependency or design-system installation is recommended for this review. Better Design's existing-screen search returned no catalogue matches; its guidance was to preserve the current design and fix the specific issues instead.

## Coverage and limitations

**Source and feature-map coverage:** The current feature map lists the single `/` route and the Explore, My models, Inspect, viewer, measure, clip and offline flows. Source inspected for the main page, viewer toolbar and personal model library. The feature map and existing review rules were read.

**Completed checks:** Current production deployment workflow status verified successful; mobile screenshot captured at 412 × 823; workspace copy checked with Better Design; route and component structure inspected.

**Not completed:** Interactive five-perspective first-visit walks (the Browser Use connection had insufficient credits); keyboard-only traversal and Escape/focus-return tests; upload/open/delete workflows with disposable test files; direct measurement of spacing at 1440, 1728, 390 and 320 widths; measured contrast ratios; full screen-reader/axe pass; reliable desktop screenshot (the desktop capture was visibly corrupted); browser-based inspection of every panel state; physical-device validation. Lighthouse mobile and desktop audits were started but had not returned results at the time of this report. No score is assigned because the app was not fully measured.

**Screens checked:** `/` initial workspace screenshot and source.  
**Screens/states not visually reached:** Explore sample selection, My models saved/empty states beyond source, Inspect populated/empty states, measurement, clipping, import progress/error/success, offline/install prompts, fullscreen and theme switching. These are listed in the feature map but were not all walked in a live interactive session.

## Next review gate

1. Run the neutral sample/WebGL and model-statistics regression in CI; verify the live render at the next browser review.
2. Retest the shortened copy and local-library states in the live application.
3. Verify the collapsed mobile tool sheet at 320, 375, 390 and 412 CSS px.
4. Complete keyboard, spacing, contrast and physical-device checks before assigning a quality score.

---

> **Historical audit:** This review was prepared before the sample-only product-scope decision (ADR 0005, 1 January 2027). Its preset-card, model-source and public-catalogue recommendations are superseded and must not be treated as current tasks. The current scope is built-in sample designs plus private local model imports. Use [UI-IMPLEMENTATION-ROADMAP.md](../docs/UI-IMPLEMENTATION-ROADMAP.md), [UI-QUALITY-AUDIT.md](../docs/UI-QUALITY-AUDIT.md) and [ADR 0005](../docs/decisions/0005-built-in-samples-only.md) for current direction.

# MeshSpace — Whole-app UI audit and ForgeKit-aligned improvement plan

**Date:** 14 December 2026  
**Live site:** https://leenusdarnal.github.io/MeshSpace/  
**Reference:** ForgeKit Design System and Interface Quality Guide; Interface Design and Data Visualization Guide; Quality Gates; Better Design app review rules and Three.js guide.

**Coverage:** 1 SvelteKit route source-reviewed; 3 primary workspace panels; 10 reusable UI components; key viewer/import/measure/clip/offline/theme states inventoried. Supplied mobile and zoomed-out desktop screenshots reviewed. **Findings: 0 critical, 4 serious, 10 moderate, 3 minor.** No application code was changed.

## Executive assessment

MeshSpace has a strong functional base and a distinctive dark studio identity with purple/cyan accents. Keep the 3D viewport central, preserve the three workspace panels (Explore, My models, Inspect), and retain import, local library, presets, model sources, measurement, clipping, export, fullscreen, offline and PWA functionality.

This is a focused refinement, not a wholesale redesign and not a copy of ForgeKit's documentation-site layout.

**Important screenshot clarification:** the zoomed-out screenshots supplied by the owner are **desktop mode**, not mobile. Their two-column source/catalogue layout is intentional and must not be removed because the screenshot is scaled down. Test desktop at its actual CSS viewport and browser zoom separately from mobile at 390 CSS px.

## Product task and constraints

**Primary task:** open or import a 3D model, orient and inspect it in a clear viewport, and optionally measure, clip, export or keep it available offline.

Preserve local-only import/library privacy, public/private model separation, creator attribution and licensing, supported formats, the wrapped bangle sample (including four triple-wrap clusters), all existing viewer tools, offline caching and PWA behavior.

## Screens and states inventoried

One route: `/` (`src/routes/+page.svelte`), shared layout (`+layout.svelte`, `+layout.ts`) and global styles (`src/app.css`).

Reviewable states:
1. Explore: preset loading/error/empty/no-results/list/attribution; source search/filter/no-results; sample designs.
2. My models: empty/saved/loaded library; import select/progress/cancel/success/error.
3. Inspect: empty inspector, dimensions, geometry counts, mesh search and visibility.
4. Viewer: preparing/ready/error, camera presets, auto-rotate, export, fullscreen and drag/drop.
5. Measure: distance/angle, units, endpoint selection, result, pause/resume and clear.
6. Clip: axis, offset, centre and close.
7. Mobile active-tool sheet: collapsed/expanded.
8. Offline/PWA: online/offline, cache progress/saved/removed and install availability.
9. Theme: dark and light.

A route/state map is included in `.better-design/feature-map.json`.

## Findings

Labels: **Measured** means a tool measured rendered output; **Derived** means supported by source inspection; **Inferred** means judged from supplied screenshots/design principles and needs the follow-up verification stated.

### Serious

#### BD-VIEWER-01 — Canvas hint and action toolbar overlap on mobile
**Evidence:** Inferred from supplied mobile screenshot; confirmed by source.  
**Where:** `src/routes/+page.svelte:1402-1406`; `src/app.css:103-107`.  
The gesture hint and action toolbar are independently positioned at the bottom left/right of the same canvas. They visibly collide at narrow widths.  
**Fix:** Put the hint and actions in separate layout rows or reserve non-overlapping regions; wrap/scroll compact actions without covering the hint or model.

#### BD-THEME-01 — Light-theme text and saved-model states lack reliable contrast
**Evidence:** Inferred from supplied light-theme screenshot; source-derived, not contrast-measured.  
**Where:** `src/app.css:3-7,127-155` and component-specific colors in the catalogue, library and inspector.  
Light theme overrides only selected utility classes; several muted/status/disabled colors remain based on dark surfaces. Filenames, Remove actions and loaded details appear washed out in the supplied screenshot.  
**Fix:** Define semantic surface, primary/secondary/muted text, border, selected, focus, success, warning, danger and disabled roles; apply them consistently and measure WCAG contrast in both themes.

#### BD-PRESET-01 — Three preset actions wrap awkwardly in compact cards
**Evidence:** Inferred from supplied mobile screenshot; source-derived.  
**Where:** `src/lib/components/PresetModelBrowser.svelte`, three-column action grid.  
“Open preset”, “Download GLB” and “Save offline” share three equal columns, causing labels to wrap and the action area to grow disproportionately.  
**Fix:** Keep Open as the primary action; arrange download/offline actions in a compact secondary row or accessible actions disclosure. Do not hide offline saving.

#### BD-PERF-01 — Three.js rendering and auto-rotation need device/motion policies
**Evidence:** Derived from source; FPS was not measured.  
**Where:** `src/routes/+page.svelte:171-174,197-200,236-242,246-248`.  
Pixel ratio is capped at 1.75, but the render loop runs continuously while mounted and OrbitControls auto-rotation is always enabled. ForgeKit's Three.js guidance recommends conservative pixel ratio for large canvases, pausing off-screen rendering, profiling on phones and respecting reduced motion in JS-driven animation.  
**Fix:** Respect `prefers-reduced-motion`, default auto-rotation off when requested, pause/throttle rendering when the viewport is off-screen, and benchmark lower mobile pixel ratios (e.g. 1.0–1.25) before choosing a threshold. Record FPS, draw calls, memory observations and model asset sizes on a mid-range Android device.

### Moderate

#### BD-RESP-01 — Desktop zoom and responsive breakpoints need separate evidence
**Evidence:** Inferred from screenshots and owner clarification.  
**Where:** `src/app.css:78-112,156-174`; `+page.svelte:1266`.  
The supplied zoomed-out screenshots are desktop mode. Two-column catalogue/source cards and adjacent sample content are intentional. Browser zoom changes the effective CSS viewport; physical screenshot size alone cannot identify a breakpoint.  
**Fix:** Preserve desktop two-column behavior. Test 390, 768, 1024, 1440 and 1728 CSS px; record CSS viewport and zoom factor for zoomed-out desktop evidence.

#### BD-SOURCE-01 — Model-source cards give all metadata similar emphasis
**Evidence:** Inferred from supplied desktop screenshots and derived from source.  
**Where:** `src/lib/components/ModelSourceBrowser.svelte`.  
Cards repeat category, description, formats, access/licence text and the same external action.  
**Fix:** Lead with source name and concise purpose; show compact format/licence metadata and one external action. Keep licence conditions accessible before leaving or downloading.

#### BD-CATALOG-01 — Preset catalogue repeats three equal-weight actions on every row
**Evidence:** Derived from source and inferred from screenshots.  
**Where:** `src/lib/components/PresetModelBrowser.svelte`.  
The repeated three-action row adds visual noise and page length.  
**Fix:** Make Open primary, keep download/offline secondary, align peer-card footers, and choose list/grid from the available container width.

#### BD-THUMB-01 — Preset fallback is a generic glyph tile
**Evidence:** Derived from source; placeholder glyphs visible in supplied screenshots.  
**Where:** `src/lib/components/PresetModelBrowser.svelte`.  
A 3D catalogue benefits from model-specific previews.  
**Fix:** Prefer generated previews from the actual model or supplied preview images; preserve aspect ratio, lazy loading, fallback and appropriate alt text. Never use unrelated stock imagery.

#### BD-TOKENS-01 — Semantic design tokens are incomplete
**Evidence:** Derived from source.  
**Where:** `src/app.css:3-7,127-155` and Svelte component styles.  
Only `--ms-accent` and `--ms-cyan` are declared as custom tokens; many colors and sizes are hard-coded.  
**Fix:** Document a small semantic color, type, spacing, radius, elevation and focus scale. Migrate in focused steps while preserving the brand; do not add a large UI dependency for token wrappers.

#### BD-MOTION-01 — CSS reduced-motion does not cover Three.js
**Evidence:** Derived from source.  
**Where:** `src/app.css:113`; `+page.svelte:197-200,236-242`.  
CSS transitions are reduced, but camera auto-rotation and the renderer loop are not.  
**Fix:** Centralize motion preference and apply it to OrbitControls and future camera choreography; keep manual camera controls available.

#### BD-A11Y-01 — Add skip navigation and verify focus after panel changes
**Evidence:** Derived from source; not keyboard-tested in this pass.  
**Where:** `src/routes/+layout.svelte`; `+page.svelte:1266,1415-1422`.  
There is no skip-to-workspace link before the header. Conditional panel changes also need predictable focus/announcement verification.  
**Fix:** Add a focus-visible skip link to main; verify focus and assistive-technology state after switching panels.

#### BD-COPY-01 — Explore contains repeated explanatory copy
**Evidence:** Derived from source and earlier text-only Better Design comprehension checks; not user research.  
**Where:** `PresetModelBrowser.svelte`, `ModelSourceBrowser.svelte`, sample-design section in `+page.svelte`.  
**Fix:** Use one concise introduction per section, while retaining privacy, attribution, licensing and provider-boundary disclosures where needed.

#### BD-INSPECT-01 — Inspector should lead with geometry values
**Evidence:** Derived from source and supplied screenshot.  
**Where:** `src/lib/components/ModelInspector.svelte`.  
The unit explanation appears before the most useful dimensions/counts.  
**Fix:** Lead with X/Y/Z and mesh/material/vertex/triangle counts; keep format-unit caveats close but visually secondary.

#### BD-IA-01 — Explore information architecture needs an explicit decision
**Evidence:** Inferred; Better Design lists navigation/IA as a review-rule coverage gap.  
**Where:** `+page.svelte:1415-1422`, preset/source browsers.  
Explore combines presets, sources and sample designs in one long panel. This is defensible for a single-page workbench but hierarchy is unclear.  
**Fix:** Keep Explore/My models/Inspect as top-level panels; make reviewed presets primary and sources/sample designs secondary. Document the decision before adding more navigation.

### Minor

#### BD-COPY-02 — Measurement “Done” label is ambiguous
**Evidence:** Derived from source and earlier comprehension check.  
**Where:** `src/lib/components/MeasurementPanel.svelte`.  
**Fix:** Use state-specific “Stop measuring” / “Resume measuring”; retain “Clear” for removing the result.

#### BD-ICON-01 — Text glyphs are used as some icons
**Evidence:** Derived from source.  
**Where:** `ClippingPanel.svelte`, `PersonalModelLibrary.svelte`, `ModelInspector.svelte`, `PresetModelBrowser.svelte`.  
**Fix:** Inventory the existing icon options and standardize control icons; retain visible text labels for important actions.

#### BD-META-01 — Dot-separated metadata is repeated
**Evidence:** Derived from source and visible in screenshots.  
**Where:** `PresetModelBrowser.svelte`; `+page.svelte:1409-1412,1546`.  
**Fix:** Separate category, format and size with spacing/labels rather than dense dot-joined strings.

## What to preserve

- MeshSpace dark studio identity and purple/cyan accents.
- Central 3D viewport and intentional desktop two-column workspace.
- Explore, My models and Inspect panels.
- Camera presets, rotation, reset, image export and fullscreen.
- Local import/drop, progress, cancellation and error feedback.
- Device-local library and privacy/backup caveat.
- Reviewed presets, source links, attribution and licences.
- Offline cache and PWA behavior.
- Measure, units and clipping tools.
- Mobile active-tool bottom sheet.
- Plain and wrapped bangle samples, including four triple-wrap clusters.
- Existing Playwright/axe tests; extend rather than replace them.

## Additional ForgeKit-aligned opportunities

1. **Task-first Explore:** lead with search and reviewed presets; keep sources and sample designs secondary.
2. **Progressive disclosure:** secondary download/cache/attribution details should not compete with opening a model.
3. **Container-aware cards:** choose list/grid from panel width, not only viewport width. The desktop zoomed-out screenshot is not evidence that desktop two-column layout is wrong.
4. **Model-derived previews:** generate thumbnails from geometry where practical, with stable fallbacks.
5. **Inspector scan order:** geometry values first; technical caveats secondary.
6. **Renderer policy:** reduced motion, off-screen pause, mobile pixel-ratio tuning and measured asset/FPS budgets.
7. **WebGL fallback:** explain when WebGL is unavailable and preserve non-viewer page functionality. This is a Better Design 3D coverage gap, not a rule violation.
8. **Search acceptance:** test query/category combination, no-results, query retention, reset and keyboard behavior. Search is a Better Design rule coverage gap; these are product acceptance criteria.
9. **Recovery clarity:** explain whether a failed model load preserved the previous model and what action is available next.
10. **Traceable delivery:** every implementation PR links finding IDs to observable acceptance criteria and separate visual/test evidence.

## ForgeKit guideline comparison

| Guidance | MeshSpace assessment | Action |
|---|---|---|
| Task-first hierarchy | Task is clear; Explore is crowded | Prioritize open/import |
| Spacing scale | Mixed arbitrary values | Document scale and migrate incrementally |
| Typography roles | Small metadata/one-off sizes | Define roles; test zoom and long labels |
| Semantic color | Two custom tokens; partial light overrides | Tokenize and measure both themes |
| Surfaces/depth | Studio style is coherent; repeated cards add density | Reduce redundant actions/containers |
| Component states | Import/catalogue states exist | Test each state and recovery |
| Imagery | Some presets use glyph fallback | Model previews and fallback |
| Responsive behavior | Desktop two-column intentional; mobile stacks | Test CSS widths and zoom separately |
| Motion | CSS reduced motion exists; Three.js not preference-aware | Apply preference to scene |
| Accessibility | Labels and touch tests exist; skip link missing | Keyboard, focus, axe, contrast |
| Quality gates | E2E definitions are broad | Run CI and record actual outcomes |

ForgeKit is a guide-first project, not a MeshSpace UI kit. Reuse its principles, not its docs navigation, palette or templates.

## Implementation sequence (documentation only)

**P0:** fix mobile viewer overlap; correct light-theme contrast; simplify preset action layout.  
**P1:** refine preset/source cards and model previews; improve Explore hierarchy; lead Inspect with geometry; add skip link and clearer Measure labels.  
**P1 performance:** reduced-motion support, off-screen render pause, mobile pixel-ratio benchmark and WebGL fallback.  
**P2:** semantic tokens, icon consistency, metadata formatting and responsive/zoom verification.

## Acceptance criteria for implementation

- Mobile at 390/430 CSS px: no horizontal overflow, viewer hint/actions never overlap, preset actions readable and tappable.
- Intermediate at 768/1024 CSS px: no squeezed cards or clipped controls.
- Desktop at 1440/1728 CSS px: viewport remains primary; source/catalogue layout uses available space; sample panel aligns intentionally.
- Record CSS viewport and browser zoom for zoomed-out desktop captures; do not label them mobile.
- Text and controls meet WCAG AA contrast in both themes; verify focus, keyboard operation, screen-reader labels and enlarged text.
- Reduced motion disables auto-rotation and non-essential movement while preserving manual controls.
- Off-screen rendering pauses/resumes without losing model or camera state.
- Benchmark mid-range Android and desktop using representative model sizes; record FPS, render pixel ratio, draw calls, memory observations and asset weight.
- WebGL failure shows a useful fallback.
- Search/filter combinations, empty states, imports, library, attribution, offline save/remove, measurement, clipping, export, fullscreen and bangle samples remain regression-tested.

## Verification record and limits

| Check | Result |
|---|---|
| Route/component inventory | Source-reviewed: one route, shared layout, ten reusable components |
| State/flow inventory | Added in `.better-design/feature-map.json` |
| ForgeKit design/interface/quality guidance | Read and compared |
| Better Design app review rules | Whole-app workflow, visual, accessibility, animation, content and coverage gaps reviewed |
| Earlier comprehension checks | Explore, My models, Inspect, Measure and Clip; text-only, not user research |
| Supplied screenshot review | Completed; desktop zoomed-out mode distinguished from mobile |
| Spacing at 390/1440/1728 | NOT MEASURED — completed rendered captures unavailable |
| Full first-visit browser walk | NOT COMPLETED |
| Playwright/axe execution | Test definitions inspected; suite not executed in this documentation pass |
| Contrast ratios | NOT MEASURED |
| Real-device FPS/memory | NOT MEASURED |
| Build/deploy/CI | NOT RUN — documentation-only change |

Source review, screenshot review, test definitions, test execution and production smoke tests are different evidence. Do not report one as another.

## Files reviewed

**MeshSpace:** `docs/PROJECT-BRIEF.md`; `src/routes/+page.svelte`; `src/routes/+layout.svelte`; `src/routes/+layout.ts`; `src/app.css`; all ten components: ViewerCanvas, ViewerToolbar, MeasurementPanel, ClippingPanel, ImportFeedback, OfflineStatus, PresetModelBrowser, PersonalModelLibrary, ModelInspector, ModelSourceBrowser; `e2e/workspace.spec.ts`.

**ForgeKit:** `docs/DESIGN-SYSTEM-GUIDE.md`; `docs/INTERFACE-DESIGN-AND-DATA-VISUALIZATION.md`; `docs/QUALITY-GATES.md`; `docs/PROJECT-STARTER-GUIDE.md`; Better Design review rules and Three.js renderer/performance guide.

**Not checked:** complete live interaction walkthrough; measured spacing; computed contrast ratios; keyboard/screen-reader session; real-device FPS/memory profile; CI/build/deployment. Better Design identifies 3D scene performance/WebGL fallback, search, navigation/IA, onboarding and file upload as rule coverage gaps; recommendations for those are product criteria, not claimed rule violations.

**Change boundary:** documentation and feature/state inventory only. No application source, styles, model assets, dependencies, tests or deployment configuration changed.
