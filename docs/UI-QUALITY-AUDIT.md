# MeshSpace UI quality audit and evidence log

This document records observed UI defects and the evidence used to verify fixes. Source inspection and automated tests are not substitutes for inspecting rendered screens or testing a physical device.

## Evidence classification

- **Native mobile:** browser rendered at a mobile viewport/device configuration (for example 390px CSS width).
- **Desktop:** browser rendered at a desktop viewport.
- **Desktop-site mode on phone:** mobile browser requesting desktop layout. Useful as a separate stress/reference capture, but not proof of native mobile breakpoint behaviour.
- **Automated:** Playwright, Axe, build, type or unit-test evidence.
- **Physical device:** direct interaction on a named device, OS and browser.
- **Manual accessibility:** keyboard, screen-reader, contrast and reduced-motion review.

## Target capture matrix

| Viewport                                     | Evidence class        | Required states                                                                          | Status                                                                                                                 |
| -------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 390 × 844                                    | Native mobile         | Default, sample selector, My Models, Inspect, Measure, Clip, import feedback, light/dark | Automated captures current; manual visual/state review pending                                                         |
| 768 × 900                                    | Tablet/narrow desktop | Default, sample selector, Inspect and viewer controls                                    | Automated capture current; manual review pending                                                                       |
| 1440 × 1000                                  | Desktop               | Default, sample selector, library, inspector and both themes                             | Automated capture current; manual review pending                                                                       |
| 1728 × 1100                                  | Wide desktop          | Default, sample selector, inspector and toolbar spacing                                  | Automated capture current; manual review pending                                                                       |
| POCO X5 Pro / Android 14 / Brave for Android | Physical device       | Theme, touch, import, local library, offline and model performance                       | Partial: install, standalone launch and offline app-shell reopening previously user-verified; remaining checks pending |

## Initial screenshot-derived observations

The user supplied six screenshots from a POCO X5 Pro using Brave for Android. Some captures were made with desktop-site mode enabled, so those captures remain a separate evidence class.

The initial observations included a crowded narrow-screen header, long preset browsing, viewer controls competing with the model and separation between the sample content and workspace. The sample-only product scope removes the public catalogue and source directory; fresh captures should now assess the built-in sample selector as the only Explore content.

## Current startup model

The first-run viewer now uses the locally bundled Grab3D Gold Wristwatch GLB (CC0 1.0), rather than the former neutral sphere. It contains 14,822 triangles, five named mesh parts and three embedded 2K PBR texture images. The asset is served locally at `/MeshSpace/models/wristwatch.glb`; first-run runtime loading must not contact Grab3D. The wristwatch is the startup showcase only and is not added to the Explore selector or My Models. Plain Gold Bangle and Wrapped Gold Bangle remain the two selectable examples.

Automated asset metadata checks are added. Fresh rendered screenshots and post-deployment mobile/desktop verification remain required before marking the startup visual as Verified.

## Audit findings log

| ID      | Finding                                                                     | Severity | Evidence                                                          | Status                                                                                                                                                                                                                                 | Fix / retest                                                                                               |
| ------- | --------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| UIQ-001 | Theme selection and accessible appearance control                           | High     | Initial screenshots and subsequent appearance implementation      | Implemented in PR #93; automated checks passed                                                                                                                                                                                         | Manual contrast, full keyboard and screen-reader review remains in UI-7                                    |
| UIQ-002 | Public catalogue increased browsing length and repeated actions             | High     | User screenshots and old catalogue implementation                 | Retired by product decision ADR 0005 on 1 January 2027                                                                                                                                                                                 | Public catalogue, third-party model directory and bundled public model files removed in the current change |
| UIQ-003 | Header density at phone widths                                              | Medium   | User screenshots; desktop-site captures kept separate             | Current automated responsive run [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784) passed                                                                                                             | Manual recheck of import and appearance controls at 320/360/390px remains                                  |
| UIQ-004 | Viewer toolbar competes with canvas on narrow screens                       | Medium   | PR #93/#94 responsive captures at 320/360/390px                   | Implemented in PR #94; automated bounding-box regressions passed                                                                                                                                                                       | Include in final physical-device review                                                                    |
| UIQ-005 | Built-in sample design selector should remain visually connected to Explore | Medium   | Initial screenshot hierarchy review                               | Closed: live rendered sample-only Explore selector reviewed 1 January 2027; compact and grouped under Sample designs                                                                                                                   | Physical-device fit remains in Phase 10C                                                                   |
| UIQ-007 | Metallic models render too dark compared with the wristwatch                | High     | User screenshots of Plain and Wrapped Gold Bangle, 1 January 2027 | Closed for desktop rendering: PR #111 global studio lighting fix; live review confirms both bangles clearly illuminated in Light and Dark, with four wrap stations distinct; wristwatch highlights controlled in inspected Light state | Physical Android GPU/theme check remains in Phase 10C                                                      |
| UIQ-006 | Public preset-card action wrapping                                          | Medium   | PR #92/#95 screenshots                                            | No longer applicable; preset cards were removed by ADR 0005                                                                                                                                                                            | Do not recreate preset card actions under the sample-only scope                                            |

## Verification log

Add entries with date, commit/PR, device or viewport, test performed, result and evidence link. Do not write “passed” without actual observed results.

| Date       | Commit / PR        | Evidence class         | Test                                                                       | Result                                                                                                                                                                                              | Evidence                                                                                                                                                                                           |
| ---------- | ------------------ | ---------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-13 | Main before PR #72 | Automated              | Main verification run #269                                                 | Passed                                                                                                                                                                                              | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072559                                                                                                                                 |
| 2026-12-13 | Main before PR #72 | Deployment             | GitHub Pages deployment #153                                               | Passed                                                                                                                                                                                              | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072581                                                                                                                                 |
| 2027-01-01 | Main after PR #111 | Automated              | 199 unit tests; 46 Playwright tests (2 skipped); audit/build/Axe           | Passed                                                                                                                                                                                              | https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784                                                                                                                                 |
| 2027-01-01 | Main after PR #111 | Deployment             | GitHub Pages deploy                                                        | Passed                                                                                                                                                                                              | https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833                                                                                                                                 |
| 2027-01-01 | Main after PR #112 | Manual rendered visual | Live browser: wristwatch + both bangle samples; Light and Dark appearances | Passed for inspected desktop states: both bangles showed continuous gold reflections in both themes; wraps distinguishable; wristwatch highlights controlled in Light. Physical Android not tested. | Interactive browser screenshots captured in the 1 Jan 2027 QA session; automated captures [#18413616129](https://github.com/leenusdarnal/MeshSpace/actions/runs/53167848368/artifacts/18413616129) |
| 2027-01-01 | Main after PR #111 | Automated captures     | Responsive acceptance screenshot artifact                                  | Uploaded; manual visual review pending                                                                                                                                                              | https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770                                                                                                           |

## Manual review checklist

- [ ] Review native 390px layout; do not substitute desktop-site-mode screenshots.
- [ ] Review tablet and desktop widths at 768, 1440 and 1728px.
- [ ] Review Explore sample selector, My Models, Inspect, Measure, Clip and import-feedback states.
- [ ] Review light, dark and system appearance modes.
- [ ] Check 44px touch targets for frequently used controls.
- [ ] Check no horizontal overflow and no overlapping panels.
- [ ] Test keyboard navigation, visible focus and Escape behaviour.
- [ ] Test screen-reader names, state announcements and heading hierarchy.
- [ ] Test contrast in both themes.
- [ ] Test reduced-motion preference.
- [ ] Test theme persistence and storage-unavailable fallback.
- [ ] Test private model save/reopen/remove and offline behavior.
- [ ] Profile representative small/medium/large models on the physical Android device.
- [ ] Verify deployed GitHub Pages paths under `/MeshSpace`.

## Updating this audit

For every issue, include a stable finding ID, severity and user impact, screenshot or reproducible test evidence, evidence class, fix PR/commit, retest result and remaining limitations. Never mark a finding closed solely because code was changed; close it after the relevant rendered state or regression test is reviewed.

## Implementation completion — 1 January 2027

The current implementation PR adds the following source-level and automated improvements:

- My Models distinguishes loading, empty, available and unavailable storage states.
- Saved rows show format, file size and save date; the currently open model is identified, and opening shows progress.
- Removing a saved model requires a separate confirmation step. Cancelling leaves the IndexedDB record intact.
- Privacy guidance is concise by default, with the browser-data caveat available on demand.
- Model Browser search has an explicit no-results state and a one-action clear path.
- Camera and viewer tool clusters have named semantic groups; the active model name announces changes.
- The first-run model is the bundled, local CC0 Gold Wristwatch; the only selectable built-in examples remain Plain Gold Bangle and Wrapped Gold Bangle. Optional bangle geometry is lazy-loaded; built-in examples remain separate from the private IndexedDB model library.

Live rendered desktop review on 1 January 2027 confirmed Plain Gold Bangle and Wrapped Gold Bangle are clearly illuminated in both Light and Dark appearances; the four triple-wrap stations are distinct, and Gold Wristwatch highlights remain controlled in the inspected Light state. UIQ-005 and UIQ-007 are closed for the inspected desktop states. Automated four-viewport captures are in artifact #18413616129. This is not physical Android or complete UI-7 sign-off: screen-reader review, full keyboard-only/manual contrast review, physical-device checks and device-performance evidence remain pending.
