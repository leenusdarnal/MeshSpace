# MeshSpace Phase 1 — Performance optimization

## Goals

Improve mobile GPU efficiency and reduce first-install work without sacrificing the approved model appearance, sample availability, local-first storage, or offline use.

## Implemented changes

## Model-independent metallic material lighting

The shared RoomEnvironment reflection strength is set to 1.35, with a balanced hemisphere fill and key/fill/rim sources. This is a viewer-level studio baseline rather than a per-sample brightness override. It is intended to keep fully metallic gold and chrome-style materials readable because metallic PBR surfaces depend primarily on environment reflections, not diffuse ambient light.

The approved watch pose, bangle geometry, and individual source materials are unchanged. Visual comparison on the live viewer across the watch and both bangle samples is part of the acceptance review; lighting changes must not clip the watch highlights or make the bangle surfaces black.

### Adaptive WebGL drawing-buffer resolution

The viewer now uses a capped device pixel ratio based on viewport width:

| Viewport width    | Maximum pixel ratio |
| ----------------- | ------------------: |
| Under 640 px      |                1.25 |
| 640–1023 px       |                 1.4 |
| 1024 px and wider |                 1.5 |

The cap is applied during renderer initialization and recalculated when the viewer container resizes. This reduces high-density mobile drawing-buffer pixels while retaining a higher desktop cap. It does not change model geometry, camera framing, or model orientation.

### Wrapped Gold Bangle instancing

The twelve decorative wrap strands share one torus geometry and one physical material and are submitted as one `InstancedMesh`. Their individual transforms and named strand metadata are retained. The wrapped bangle therefore uses two mesh draw calls (body + wrap instances) rather than thirteen (body + twelve separate strand meshes).

### Deferred startup-model precache

The bundled wristwatch GLB is approximately 1.2 MB. It is excluded from service-worker install precache and cached on the first successful same-origin model request instead. Once cached, the same model remains available offline. Other immutable app assets, the app shell, and the manifest continue to use the existing precache strategy.

### Existing code splitting preserved

The model importer and optional bangle design modules remain dynamically imported. No new runtime dependency was added.

## Regression coverage

- Unit tests cover mobile, tablet, and desktop pixel-ratio caps and invalid inputs.
- Wrapped-bangle tests verify twelve instances, strand spacing, material properties, bounds, and wireframe behavior.
- Service-worker policy tests verify that the wristwatch model is deferred while app-shell assets remain precached.
- Full CI must pass formatting, production dependency audit, unit/type checks, production build, and desktop/mobile/accessibility Playwright tests.

## Measurement and acceptance

Do not infer Lighthouse improvements from code changes alone. Compare fresh mobile and desktop Lighthouse runs against the previously recorded baseline using the same deployed URL and audit configuration.

Record:

- Performance, Accessibility, Best Practices and PWA scores.
- FCP, LCP, TBT, CLS, Speed Index, server response time, and total transfer size.
- Any new failed audits and their impact.
- Whether the model remains visually correct on mobile and desktop.

**Implementation status:** Phase 1 code changes were merged in PR #105; the shared material-independent studio lighting correction was merged in PR #111. Current main verification [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) passed production dependency audit (0 vulnerabilities), formatting, 19 unit-test files (199 tests), Svelte/type check (0 errors, 14 warnings), production build and Playwright (46 passed, 2 skipped). GitHub Pages deployment [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833) succeeded.

**Measurement status:** Post-change mobile and desktop Lighthouse audits were requested for the deployed site, but both returned pending audit widgets and the follow-up result endpoint was unavailable due to the connected audit service's usage limit. No post-change scores or improvement are claimed. Repeat comparable mobile/desktop Lighthouse runs when audit access is available; physical-device frame pacing, memory and low-memory acceptance remain separate Phase 10C work.
