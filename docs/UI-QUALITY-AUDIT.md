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
| 390 × 844                                    | Native mobile         | Default, sample selector, My Models, Inspect, Measure, Clip, import feedback, light/dark | Pending fresh review                                                                                                   |
| 768 × 900                                    | Tablet/narrow desktop | Default, sample selector, Inspect and viewer controls                                    | Pending fresh review                                                                                                   |
| 1440 × 1000                                  | Desktop               | Default, sample selector, library, inspector and both themes                             | Pending fresh review                                                                                                   |
| 1728 × 1100                                  | Wide desktop          | Default, sample selector, inspector and toolbar spacing                                  | Pending fresh review                                                                                                   |
| POCO X5 Pro / Android 14 / Brave for Android | Physical device       | Theme, touch, import, local library, offline and model performance                       | Partial: install, standalone launch and offline app-shell reopening previously user-verified; remaining checks pending |

## Initial screenshot-derived observations

The user supplied six screenshots from a POCO X5 Pro using Brave for Android. Some captures were made with desktop-site mode enabled, so those captures remain a separate evidence class.

The initial observations included a crowded narrow-screen header, long preset browsing, viewer controls competing with the model and separation between the sample content and workspace. The sample-only product scope removes the public catalogue and source directory; fresh captures should now assess the built-in sample selector as the only Explore content.

## Current startup model

The first-run viewer now uses the locally bundled Grab3D Gold Wristwatch GLB (CC0 1.0), rather than the former neutral sphere. It contains 14,822 triangles, five named mesh parts and three embedded 2K PBR texture images. The asset is served locally at `/MeshSpace/models/wristwatch.glb`; first-run runtime loading must not contact Grab3D. The wristwatch is the startup showcase only and is not added to the Explore selector or My Models. Plain Gold Bangle and Wrapped Gold Bangle remain the two selectable examples.

Automated asset metadata checks are added. Fresh rendered screenshots and post-deployment mobile/desktop verification remain required before marking the startup visual as Verified.

## Audit findings log

| ID      | Finding                                                                     | Severity | Evidence                                                     | Status                                                                                                     | Fix / retest                                                                                               |
| ------- | --------------------------------------------------------------------------- | -------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| UIQ-001 | Theme selection and accessible appearance control                           | High     | Initial screenshots and subsequent appearance implementation | Implemented in PR #93; automated checks passed                                                             | Manual contrast, full keyboard and screen-reader review remains in UI-7                                    |
| UIQ-002 | Public catalogue increased browsing length and repeated actions             | High     | User screenshots and old catalogue implementation            | Retired by product decision ADR 0005 on 1 January 2027                                                     | Public catalogue, third-party model directory and bundled public model files removed in the current change |
| UIQ-003 | Header density at phone widths                                              | Medium   | User screenshots; desktop-site captures kept separate        | Automated responsive screenshots reviewed in prior runs at 320–1728px; current branch requires a fresh run | Recheck import and appearance controls at 320/360/390px                                                    |
| UIQ-004 | Viewer toolbar competes with canvas on narrow screens                       | Medium   | PR #93/#94 responsive captures at 320/360/390px              | Implemented in PR #94; automated bounding-box regressions passed                                           | Include in final physical-device review                                                                    |
| UIQ-005 | Built-in sample design selector should remain visually connected to Explore | Medium   | Initial sample/catalogue hierarchy review                    | Pending fresh sample-only review                                                                           | Keep one compact sample selector and ensure it does not compete with the viewer                            |
| UIQ-006 | Public preset-card action wrapping                                          | Medium   | PR #92/#95 screenshots                                       | No longer applicable; preset cards were removed by ADR 0005                                                | Do not recreate preset card actions under the sample-only scope                                            |

## Verification log

Add entries with date, commit/PR, device or viewport, test performed, result and evidence link. Do not write “passed” without actual observed results.

| Date       | Commit / PR        | Evidence class | Test                         | Result | Evidence                                                           |
| ---------- | ------------------ | -------------- | ---------------------------- | ------ | ------------------------------------------------------------------ |
| 2026-12-13 | Main before PR #72 | Automated      | Main verification run #269   | Passed | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072559 |
| 2026-12-13 | Main before PR #72 | Deployment     | GitHub Pages deployment #153 | Passed | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072581 |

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
- The neutral starter remains a lightweight built-in procedural sample. No public model catalogue or additional model assets are introduced.

These are implementation changes, not visual acceptance claims. Live rendered review, full keyboard/screen-reader review, physical Android checks and fresh four-viewport captures remain pending for the next session as requested. Do not mark UI-7 Verified until that evidence is recorded.
