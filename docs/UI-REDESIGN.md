# MeshSpace workspace UI redesign

## Intent

Make the browser-based 3D viewer feel like a focused, approachable studio on desktop and mobile. Opening and inspecting a model is the primary task, so the canvas is the visual anchor and secondary tasks are progressively disclosed.

## Confirmed product constraints

- MeshSpace remains a general-purpose, model-agnostic 3D viewer.
- SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js remain the approved stack.
- Personal model files remain in the browser; no upload endpoint or account backend is introduced.
- Import formats, size limits, viewer tools, measurement/clipping behavior, offline boundaries and catalog licensing remain unchanged.

## Design decision

Use a dark graphite studio with restrained violet action accents and cyan privacy/readiness signals.

- Stable page title; active model name in the viewer titlebar.
- Larger viewport and a contextual Explore / My models / Inspect rail.
- The same three-way panel switcher sits below the canvas on mobile.
- Key actions and panel controls retain at least 44px hit height.
- Remove repeated quick-tips/promotional content; retain useful formats, privacy and state information.
- Purposeful short motion respects reduced-motion preferences.

## Preserved behavior

Camera presets, auto rotation, reset, fullscreen, image export, measurement, clipping, preset search/open/offline caching, private library save/reopen/remove, mesh inspection/visibility, sample designs, drag-and-drop and picker import, cancellation and validation feedback.

## Acceptance criteria

1. One stable H1; active model name visible after selection/import.
2. Panel navigation switches visible content and exposes selected state accessibly.
3. Viewport remains dominant on desktop and has no horizontal overflow on narrow screens.
4. Controls retain accessible names, focus states and touch-sized hit areas.
5. Personal imports remain local; no model payload reaches a server.
6. Existing import/offline/preset/viewer/accessibility E2E coverage passes.
7. Production build and GitHub Actions verification pass before merge.

## Verification boundary

Code and CI checks do not constitute visual approval. Compare deployed before/after at matching mobile (390px) and desktop widths; report unavailable physical-device or screen-reader checks.

## Extended visual direction — December 2026

The existing graphite/violet studio remains the visual foundation. The following refinements extend the design without replacing the workspace architecture or changing model/import behavior.

### Appearance system
- Provide **Light**, **Dark** and **System** choices. Persist an explicit user choice locally; System follows the operating-system preference until the user chooses an override.
- Apply theme tokens consistently to the app shell, header, panel navigation, catalogue cards, forms, empty states, inspector and feedback states.
- Keep the 3D viewport/studio backdrop dark in both themes initially, so model lighting and material presentation remain predictable. Review this decision during visual QA rather than assuming the entire canvas must invert.
- Verify text, muted text, borders, focus indicators, disabled states, selected states and status colours in both themes.

### Preset catalogue
- Offer a compact, thumbnail-led catalogue that reduces repeated vertical card height.
- Add category filtering, sorting and a clear search affordance; preserve the existing search-by-name/description/category behavior.
- Provide grid and list presentation where useful, with a preference for a responsive grid on wider screens and a compact list option on phones.
- Each preset card should communicate model name, category and useful file/licence metadata without repeating multiple prominent actions.
- Keep **Open preset** and **Save offline / Remove offline** distinct, accessible actions; offline state must remain truthful and must not imply that opening a preset automatically saves it.

### Viewer and tool controls
- Keep the model canvas dominant and avoid placing multiple competing panels over it.
- Group camera/view actions separately from model tools and export actions.
- On narrow screens, present secondary tools in one predictable collapsible tray/bottom sheet; only one measurement or clipping panel should compete for the available viewport space at a time.
- Preserve camera presets, reset, fullscreen, measurement, clipping, export, mesh visibility and keyboard access.

### My Models library
- Make the device-local nature of personal files explicit.
- Use consistent model rows/cards with filename, format, file size when available, and clear open/remove actions.
- Distinguish personal models from public presets and never upload personal model bytes.

### Motion and navigation
- Use short, purposeful transitions for panel changes, catalogue filtering and expandable tool groups.
- Respect `prefers-reduced-motion`; no essential information or action may depend on animation.
- Keep Explore / My models / Inspect navigation stable and reachable without obscuring the viewer on mobile.

### Responsive evidence rules
- Test native responsive widths at 390px, 768px, 1440px and 1728px.
- Treat browser desktop-site mode on a phone as a separate compatibility check, not as evidence of the native mobile breakpoint.
- Capture catalogue, My Models, Inspect, light theme, dark theme and active measurement/clipping states at representative widths.
- Record any state not captured or manually reviewed as pending; do not infer visual approval from a successful build or automated test alone.

