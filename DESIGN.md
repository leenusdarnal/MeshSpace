# MeshSpace design specification

This document is the project-owned visual and interaction reference for MeshSpace. It records the existing product direction and the conventions contributors should preserve. It is not a redesign brief, a new component framework, or a claim that the current interface has passed a complete visual or accessibility audit.

The design method follows ForgeKit's [Agent Design Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/AGENT-DESIGN-GUIDE.md), [Project Design Specification Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/DESIGN-SPECIFICATION-STANDARD.md) and practical visual-hierarchy guidance. ForgeKit supplies the method, not MeshSpace's visual style.

## Status and evidence

**Source inspection:** 31 December 2026. The baseline below was derived from `src/routes/+page.svelte`, `src/app.css`, `README.md` and the repository's package scripts.

- **Observed** means visible in the current markup, styles or documented behavior.
- **Inferred** means a product rule that follows from those observations and should guide consistent future work.
- **Unknown / not yet verified** means rendered behavior, contrast, assistive-technology support or device behavior still needs direct testing.

This is a source-grounded baseline. The deployed Pages review recorded below predates the sample-only product-scope change on 1 January 2027 and is retained as historical evidence. The current workspace uses a neutral procedural sample and built-in optional sample designs; the public catalogue and third-party source directory have been removed. Do not describe contrast, full keyboard support, screen-reader behavior or responsive visual quality as fully verified.

## Experience direction

**Primary task:** help people explore, rotate, compare and inspect 3D models in a browser, including on touch devices, while keeping personal model files on the user's device.

**Experience direction:** a focused, precise 3D studio. The model and its viewport are the primary experience; surrounding controls should be easy to discover but should not compete with the model.

Design principles:

1. **Let the model lead.** Keep the 3D viewport visually dominant and give it enough usable space for inspection.
2. **Keep controls close to their task.** Camera, measurement, clipping, export and model-management actions should remain grouped with the viewer or the workspace panel they affect.
3. **Make local handling clear.** Preserve the local-first promise and distinguish device-local models from built-in sample designs.
4. **Stay general-purpose.** Bangle and other specialist models are examples, not the product identity or default visual language.
5. **Prefer clarity over decoration.** Use colour, depth and motion to communicate hierarchy or state, not as decoration for its own sake.

## Page structure and hierarchy

The observed workspace has three principal regions:

- **Header:** MeshSpace identity, offline status, theme control and the primary model-import action.
- **Viewer workspace:** model name and unit context, the Three.js viewport, camera presets, viewer toolbar, contextual tool controls and viewport actions.
- **Workspace panel:** the Explore, My models and Inspect views. Keep browsing, local library management and technical inspection distinct while retaining the same panel navigation.

The viewer is the primary surface. The header and workspace panel support it. Keep the page title and privacy/local-storage message clear without making them compete with the viewport.

The empty inspector should explain what action makes it useful and provide a direct path to browse or import a model. Empty states should be helpful, not decorative.

## Visual foundations

### Typography

**Observed:** the app uses an Inter-first sans-serif stack with system fallbacks. The page title is responsive and relatively prominent. Model names and section headings provide the next level of hierarchy. Control labels, metadata and status text are smaller and quieter.

**Guidance:** retain the existing font stack unless a documented product decision changes it. Use a small set of roles: page title, section heading, body/instruction, control label and secondary metadata. Preserve browser text resizing and zoom. Keep essential instructions comfortably readable on phones; small metadata must not carry information that is necessary to complete a task.

### Colour and themes

**Observed dark-workspace values in `src/app.css`:**

- Page canvas: `#0b0d13`.
- Primary text: `#f4f2fa`.
- Lavender accent custom property: `--ms-accent: #c4b5fd`.
- Cyan status custom property: `--ms-cyan: #83dfd2`.
- Dark viewer and panel surfaces use layered charcoal/navy tones.

**Observed light-workspace values:** the light theme uses a pale neutral workspace (including `#f4f3f8`), dark ink (including `#242331`), white panel surfaces and restrained lavender selection styling.

The workspace offers **Dark**, **Light** and **System** appearance choices. System is the default for a first visit and follows the operating-system colour preference, including changes made while the workspace remains open. Explicit choices are stored locally in the browser; when storage is unavailable, the selected appearance still applies for the current session. The compact header control opens a small choice panel rather than adding a permanent selector to the header.

The light theme intentionally leaves the 3D studio viewport dark so model lighting and the visual environment remain stable. Preserve that distinction unless the product owner approves a different viewer-theme behavior.

These values are captured from current source; they are not a complete semantic token system. Several components still use utility-class literals and component-specific colour values. Do not invent a second palette or undertake a broad token migration as part of an unrelated feature. When a shared token is genuinely needed, give it a semantic role and consolidate its consumers in a separately reviewable change.

Use colour with text, shape, iconography or state semantics; never make colour the only indication of selection, error, status or meaning.

### Spacing, surfaces and shape

**Observed:** the page uses consistent horizontal gutters, grouped controls, rounded viewer/panel surfaces and restrained borders and shadows. The viewer card receives more visual depth than secondary controls. Common controls are generally around 2.75rem high; panel and viewer corner radii are typically around 1rem to 1.5rem.

**Guidance:** preserve clear spacing relationships: labels close to controls, related controls grouped, unrelated sections separated. Reuse existing component classes and Tailwind conventions before adding one-off values. Keep the viewer surface visually distinct from the surrounding workspace. Do not add a card, border, shadow or rounded container to every element by default.

## Component and interaction conventions

- **Header actions:** keep import as the primary action. Theme and offline status are supporting controls/status. Preserve accessible names when labels are visually shortened at narrow widths.
- **Viewer card:** maintain a clear model/status header, viewport, contextual controls and a concise footer for unit or format context.
- **Camera presets and workspace navigation:** expose the selected state programmatically (currently through `aria-pressed`) as well as visually. Keep labels short and understandable.
- **Viewer toolbar and floating actions:** keep controls grouped, discoverable and reachable without obscuring important model geometry. On narrow screens, prevent tool groups from covering one another or pushing the canvas beyond the viewport.
- **Workspace panels:** retain the Explore, My models and Inspect distinction. Preserve readable empty, loading, selected, disabled and error states wherever those states exist in the implementation.
- **Built-in sample designs:** treat these as optional application examples. Do not imply that sample geometry is a user's saved model or that the user must download a public preset.
- **Forms and file import:** state supported formats and relevant limitations near the action. Keep validation and file-size/error feedback understandable. Do not imply that personal models are uploaded to a server.

Use native semantic buttons, links, inputs and headings where possible. Every interactive control needs a meaningful accessible name and visible keyboard focus. Prefer explicit selected/pressed/expanded states over styling alone.

## Responsive behavior

The existing source uses these layout transitions:

- **Wide screens (about 1024px and above):** viewer and workspace panel sit side by side. Keep the viewer as the flexible, dominant column and the panel readable without allowing it to crowd the canvas.
- **Tablet and compact desktop (641px–1023px):** stack the workspace regions vertically. The panel content may use a two-column arrangement, with its leading content spanning the full row.
- **Phones (640px and below):** stack panel content, tighten page gutters and header spacing, and use a viewport height suited to touch inspection. Keep viewer actions reachable and prevent horizontal overflow.
- **Very narrow phones (420px and below):** secondary header status text may be visually reduced; at 380px and below the import label shortens while the action remains available.

The current canvas sizing is responsive: it has a larger desktop height, a shorter tablet range and a phone-specific viewport-relative height with minimum and maximum bounds. Preserve the user's ability to see and operate the model while scrolling to the workspace panel.

These are observed CSS transitions, not a substitute for testing. Check content pressure at widths around 320, 360, 390, 420, 640, 768, 1024, 1280 and 1440 CSS pixels. Test browser zoom and enlarged text as well as the nominal viewport width. Fix real overflow and interaction problems rather than hiding content merely to make a screenshot fit.

## Accessibility and motion

**Observed:** the global stylesheet defines a visible focus outline for buttons and inputs, the 3D canvas is focusable and has an accessible instruction label, panel navigation and camera presets expose pressed state, and a `prefers-reduced-motion` rule suppresses most CSS animation and transition. The panel also uses a short entrance transition.

**Guidance and verification gaps:**

- Ensure every keyboard-operable element, including links and custom controls, has a clearly visible focus indicator. Check focus in both themes.
- Test the complete workspace without a pointer, including camera presets, toolbar controls, panel navigation, import, dialogs/popovers and error recovery.
- Preserve the canvas's accessible name and concise operating instructions. Do not imply that a labelled canvas alone makes all 3D operations accessible.
- Check contrast for text, icons, borders, selected states, disabled states and focus indicators in both themes. Contrast has not been measured by this source inspection.
- Keep touch controls comfortably targetable. The compact theme toggle currently reduces to 2.6rem (about 42 CSS pixels); include it in the touch-target review rather than treating every current dimension as approved.
- Preserve reduced-motion behavior. Avoid adding nonessential animation or automatically moving content; make motion optional when it can interfere with inspection.
- Do not claim screen-reader certification or complete accessibility conformance based only on an automated axe scan or a successful build.

## Visual and interaction acceptance review

For any substantial UI change, inspect the rendered result with realistic model content at narrow phone, tablet and wide desktop widths. Review both dark and light workspace themes, including the intentionally dark viewer canvas.

At minimum, check:

- First-run / empty state, loaded model, long model name and unavailable or invalid file.
- Explore, My models and Inspect panels, including selected and empty states.
- Camera presets, viewer toolbar, measurement/clipping states, export and fullscreen controls where applicable.
- Header overflow, viewer overlays, page scrolling and panel reachability on touch devices.
- Keyboard order, focus visibility, accessible names, selected/expanded state and reduced-motion behavior.
- Text and control contrast in both themes, plus browser zoom and enlarged text.

Use the existing checks in `docs/QUALITY-GATES.md`. Keep automated test results, manual interaction checks and visual critique distinct in the completion report. A passing build or browser test does not itself certify the visual design.

## Maintenance

Update this document when an approved, shared design decision changes. Keep it aligned with implementation and tests. Record deliberate exceptions and unresolved gaps; do not turn inferred values into approved standards without review. Prefer small updates to this specification over a parallel design system or an unnecessary component-library dependency.

## Historical external visual review record — 31 December 2026 (before sample-only scope)

**Initial deployed Pages review:** the page title, local-first status, import action, viewer controls, Explore / My models / Inspect navigation, preset catalogue and model-source discovery content rendered. The page text reported the viewer ready and 32 public presets. Desktop and mobile screenshots were captured. A near-black model silhouette was initially observed and marked for controlled reproduction rather than assigned a cause.

**Follow-up read-only browser review:** on the deployed Pages site, the default **Oval Diamond & Matching Stack Ring** and the **Tree Oak** public preset both rendered with visible materials and lighting. The suspected near-black silhouette was not reproduced. The default ring showed a bright white centre stone with visible gold bands; Tree Oak showed a cyan canopy and tan trunk. This is evidence against a general viewer-lighting failure, but it does not identify the cause of the earlier isolated capture.

The desktop light theme was inspected and restored to dark at the end of the browser session. Header, panel, search inputs, model labels and the dark viewer surface remained visually distinct and readable. The review identified pale **Download GLB**, **Save offline** and **Remove offline** action text against light preset cards. The CSS correction and repeatable computed-color contrast assertions for these three light-theme states are implemented in [PR #82](https://github.com/leenusdarnal/MeshSpace/pull/82); all three assertions passed in workflow [#334](https://github.com/leenusdarnal/MeshSpace/actions/runs/52905212147). The dark-theme action states and disabled Saving… state were subsequently measured in PR #82's latest [run #341](https://github.com/leenusdarnal/MeshSpace/actions/runs/52907149284), which passed. Focus indicators, hover and selected-state contrast outside these action controls still need a dedicated measured review.

The desktop keyboard pass found a visible purple focus outline, a logical order through the header, viewer controls, panel tabs, search and preset actions, and no observed focus trap. The tested controls exposed accessible names. This was a manual desktop spot-check, not a full screen-reader or assistive-technology audit. A browser regression now also verifies keyboard activation of the Explore, My models and Inspect panel buttons using Enter and Space; PR #81 [run #346](https://github.com/leenusdarnal/MeshSpace/actions/runs/52909624005) passed all browser tests. This confirms those panel buttons' keyboard activation but does not prove complete tab order or keyboard operation for every dialog and state.

**Responsive screenshot evidence:** the passing [Verify MeshSpace run #322](https://github.com/leenusdarnal/MeshSpace/actions/runs/52836966035) and the later [run #334](https://github.com/leenusdarnal/MeshSpace/actions/runs/52905212147) uploaded responsive acceptance screenshots. The inspected set covers 390px (phone), 768px (tablet), 1440px (desktop) and 1728px (wide desktop); no obvious clipping or horizontal overflow was observed at those rendered widths. The 390px capture showed the camera and CAD controls stacked in two compact rows; the 768px capture preserved the viewer-first hierarchy with tool groups separated across the canvas. Additional automation and screenshots at every documented width (320, 360, 390, 420, 640, 768, 1024, 1280 and 1440 CSS pixels), plus the supplementary 1728px wide-screen capture, passed in [PR #84 run #339](https://github.com/leenusdarnal/MeshSpace/actions/runs/52906741753). The 11-image artifact was inspected with no visible viewport/header clipping. The evidence comes from the repository's Playwright acceptance suite.

**Still not verified:** physical-device touch behavior, full assistive-technology/screen-reader behavior, manual keyboard traversal across every state and dialog, measured contrast across all controls and themes, browser zoom/enlarged text, and Lighthouse scores. The automated panel-keyboard check is not a substitute for those manual reviews. The follow-up browser session was read-only and did not create test records. Automated desktop/mobile/accessibility browser tests passed in run #322; automated results do not certify complete accessibility or real-device behavior.

## Historical implementation update — 31 December 2026

The following changes have since been merged into `main`:

- PR [#80](https://github.com/leenusdarnal/MeshSpace/pull/80): skip-to-main navigation with a 320px focus/bounds regression.
- PR [#81](https://github.com/leenusdarnal/MeshSpace/pull/81): keyboard Enter/Space activation coverage for the three workspace panel tabs and the ForgeKit engineering baseline.
- PR [#82](https://github.com/leenusdarnal/MeshSpace/pull/82): preset action, supporting-copy, empty Inspect, Studio badge, viewer-label, disabled-state and reduced-motion contrast/behavior regressions.
- PR [#84](https://github.com/leenusdarnal/MeshSpace/pull/84): responsive acceptance at 320, 360, 390, 420, 640, 768, 1024, 1280, 1440 and 1728 CSS-pixel widths, including a long imported filename.
- PR [#86](https://github.com/leenusdarnal/MeshSpace/pull/86): Pixel 7 touch-emulation coverage for panel navigation, theme toggle and the Top camera preset.
- PR [#87](https://github.com/leenusdarnal/MeshSpace/pull/87): measured light-theme contrast for Personal Library and Model Browser content, both bulk actions, mesh search placeholder and boundaries.

PR #87's current-head [run #373](https://github.com/leenusdarnal/MeshSpace/actions/runs/52935621712) passed all 17 workflow steps, with 38 browser tests passed. The test asserts at least 4.5:1 for text and placeholder and at least 3:1 for relevant control boundaries. PR #86's current-head [run #366](https://github.com/leenusdarnal/MeshSpace/actions/runs/52916833326) passed all 17 workflow steps, with 37 browser tests passed and one skipped.

These automated results do not change the manual verification status above: physical-device testing, full screen-reader/assistive-technology review, exhaustive keyboard traversal, browser zoom/enlarged text, and a completed reproducible Lighthouse score remain outstanding. Actual discovery of the root `AGENTS.md` by the active host is also not independently observable from the GitHub workflow.


## Current product scope — 1 January 2027

MeshSpace now ships only its neutral procedural starter and the built-in optional sample designs. The public preset catalogue, bundled Kenney model files, third-party model-source directory, catalogue thumbnail plan, contribution flow and preset-specific offline cache have been removed. This scope change is recorded in [ADR 0005](docs/decisions/0005-built-in-samples-only.md). Personal model imports and the IndexedDB library remain supported and local-first. Do not use the historic catalogue screenshots and contrast findings above as acceptance evidence for the new sample-only panel; capture and review the current panel under the UI quality audit.
