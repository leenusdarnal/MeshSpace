# MeshSpace workspace UI redesign

## Intent

Make the browser-based 3D viewer feel like a focused, approachable studio on desktop and mobile. Opening and inspecting a model is the primary task, so the canvas is the visual anchor and secondary tasks are progressively disclosed.

## Confirmed product constraints

- MeshSpace remains a general-purpose, model-agnostic 3D viewer.
- SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js remain the approved stack.
- Personal model files remain in the browser; no upload endpoint or account backend is introduced.
- Import formats, size limits, viewer tools, measurement/clipping behavior, offline boundaries and catalog licensing remain unchanged.
- The dark 3D viewport remains visually stable in both light and dark application themes so model lighting and presentation are predictable.
- UI redesign work must preserve keyboard access, reduced-motion support and existing import/offline guarantees.

## Design direction

Use a polished, professional 3D studio language: graphite surfaces, restrained violet action accents, cyan privacy/readiness signals, clear typography, purposeful spacing and consistent outline iconography. Provide a complete light theme as well as dark; do not treat light mode as a simple page-background inversion.

### Workspace shell

- Keep a stable page title and show the active model name as model metadata in the viewer titlebar.
- Keep the canvas dominant; keep secondary tasks progressively disclosed.
- Use a contextual Explore / My models / Inspect navigation rail on desktop and a compact, persistent panel switcher on mobile.
- Keep header actions compact at phone widths; the theme control must remain discoverable without forcing the Import action to wrap.
- Use consistent focus, hover, pressed, disabled, loading and error states.
- Keep key interactive targets at least 44px high on touch layouts.

### Appearance system

- Provide **Dark**, **Light** and **System** appearance choices.
- Persist the explicit user choice locally in the browser; do not transmit preferences to a server.
- System follows `prefers-color-scheme` and responds to system preference changes while selected.
- First visit follows the operating-system preference unless product implementation decisions specify otherwise.
- Theme changes must cover headers, panels, catalogue cards, inputs, menus, dialogs, tool sheets, status messages, borders and text—not only the app background.
- Maintain readable contrast and visible focus indicators in both themes.
- Preserve the 3D canvas/studio treatment unless a separate model-view background control is designed and validated.
- Avoid flash-of-wrong-theme where feasible without compromising SvelteKit hydration or accessibility.

### Explore: preset catalogue

- Make browsing the 32-model catalogue faster and less vertically repetitive.
- Use compact responsive cards with useful model previews, name, category and concise metadata.
- Provide a grid/list density switch where it improves browsing at desktop/tablet widths; use a sensible single-column or compact grid on phones.
- Add category filtering and deterministic sorting (for example: name and category); retain search across name, description and category.
- Keep primary card action focused on opening a preset. Place Save offline and attribution details in a clear secondary-action area without repeating oversized buttons on every card.
- Show honest loading, unavailable, empty-search and offline states.
- Do not add remote model upload or turn personal files into public catalogue entries.

### Model previews and thumbnails

- Prefer real, locally hosted preview assets generated from or supplied with the curated model, with a documented asset/licence path.
- Keep previews lightweight and lazy-load them; avoid loading full 3D model files just to paint catalogue cards.
- Provide stable category/format fallbacks when a preview is unavailable.
- Ensure thumbnails have useful alternative text where informative; mark decorative previews appropriately.
- Preserve the catalogue's self-contained GLB and attribution contract. Preview additions must pass asset-size, licence and GitHub Pages base-path checks.

### Viewer and tool controls

- Keep camera presets and the most-used actions immediately discoverable.
- Separate camera navigation, model actions and specialist tools into clear groups.
- Avoid tool panels overlapping the model or one another.
- On narrow screens, present Measure and Clip in a single predictable collapsible bottom sheet/tool tray; allow one active specialist tool context at a time.
- Keep tool labels understandable; use one consistent outline icon family and avoid platform-dependent text glyphs as icons.
- Keep export action language user-facing (for example, “Export image”) and explain the file format in supporting text.
- Preserve existing camera, reset, fullscreen, export, measurement, clipping and mesh visibility behaviour.

### My models: private library

- Make locally saved models visually distinct from public presets.
- Show file name, format, file size and useful preview where available.
- Keep open/remove actions clear and avoid accidental deletion.
- Communicate that personal models are stored on this device/browser and are not uploaded.
- Preserve IndexedDB ownership and existing offline reopen behaviour.

### Motion and interaction

- Use short, purposeful transitions for panel changes, menus, cards and tool-sheet expansion.
- Motion must not delay essential actions or obscure state changes.
- Respect `prefers-reduced-motion`; provide immediate state changes when reduced motion is requested.
- Avoid continuous decorative animation and protect the rendering frame budget of the 3D canvas.
- Provide clear focus-visible, hover, active, selected, loading and disabled states.

## Preserved behaviour

Camera presets, auto rotation, reset, fullscreen, image export, measurement, clipping, preset search/open/offline caching, private library save/reopen/remove, mesh inspection/visibility, sample designs, drag-and-drop and picker import, cancellation and validation feedback.

## Responsive evidence rules

- Treat native mobile browser screenshots and desktop-site-mode screenshots on a phone as separate evidence classes.
- Use native responsive viewport captures at 390px and 768px, plus desktop captures at 1440px and 1728px.
- Desktop-site-mode screenshots may reveal browser scaling or desktop layout behaviour but must not be used as proof that the native mobile breakpoint is correct.
- Review the default workspace and key open states: Explore, My models, Inspect, Measure, Clip, theme menu and import feedback.
- Record actual observations and screenshot links in `docs/UI-QUALITY-AUDIT.md`; do not claim visual review based only on source code or CI.

## Acceptance criteria

1. One stable H1; active model name visible after selection/import.
2. Panel navigation switches visible content and exposes selected state accessibly.
3. Viewport remains dominant on desktop and has no horizontal overflow on narrow screens.
4. Controls retain accessible names, visible focus states and touch-sized hit areas.
5. Dark, light and system theme choices work, persist correctly and cover all workspace UI states.
6. Catalogue search, filters, sorting and grid/list density work at supported widths.
7. Catalogue thumbnails load efficiently, have fallbacks and comply with licence/base-path requirements.
8. Viewer controls and mobile tool tray do not overlap or obscure the model or each other.
9. My Models clearly communicates device-local storage and retains safe open/remove behaviour.
10. Personal imports remain local; no model payload reaches a server.
11. Reduced-motion preference is respected.
12. Existing import/offline/preset/viewer/accessibility E2E coverage passes, with new tests for theme and catalogue interactions.
13. Production build and GitHub Actions verification pass before merge.
14. Visual evidence is reviewed at all target widths; physical-device and screen-reader checks are reported separately when unavailable.

## Verification boundary

Code and CI checks do not constitute visual approval. Compare deployed before/after at matching native mobile (390px) and desktop widths; report unavailable physical-device or screen-reader checks. See `UI-IMPLEMENTATION-ROADMAP.md` for staged delivery and `UI-QUALITY-AUDIT.md` for evidence.
