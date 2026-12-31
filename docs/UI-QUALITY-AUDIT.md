# MeshSpace UI quality audit and evidence log

This document records observed UI defects and the evidence used to verify fixes. It is intentionally evidence-led: source review and automated tests are not substitutes for inspecting rendered screens or testing a physical device.

## Evidence classification

- **Native mobile:** browser rendered at a mobile viewport/device configuration (for example 390px CSS width).
- **Desktop:** browser rendered at a desktop viewport.
- **Desktop-site mode on phone:** mobile browser requesting desktop layout. Useful as a separate stress/reference capture, but not proof of native mobile breakpoint behaviour.
- **Automated:** Playwright, Axe, build, type or unit-test evidence.
- **Physical device:** direct interaction on a named device, OS and browser.
- **Manual accessibility:** keyboard, screen-reader, contrast and reduced-motion review.

## Target capture matrix

| Viewport                                     | Evidence class        | Required states                                                                  | Status                                                                                                                           |
| -------------------------------------------- | --------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 390 × 844                                    | Native mobile         | Default, Explore, My Models, Inspect, Measure, Clip, import feedback, light/dark | Pending fresh review                                                                                                             |
| 768 × 900                                    | Tablet/narrow desktop | Default, Explore, Inspect, catalogue density                                     | Pending fresh review                                                                                                             |
| 1440 × 1000                                  | Desktop               | Default, catalogue, library, inspector, both themes                              | Pending fresh review                                                                                                             |
| 1728 × 1100                                  | Wide desktop          | Default, catalogue, inspector, toolbar spacing                                   | Pending fresh review                                                                                                             |
| POCO X5 Pro / Android 14 / Brave for Android | Physical device       | Theme, touch, import, local library, offline, model performance                  | Partial: install, standalone launch and offline app-shell reopening previously user-verified; remaining UI/device checks pending |

## Initial screenshot-derived observations

The user supplied six screenshots from a POCO X5 Pro using Brave for Android. Some captures were made with desktop-site mode enabled, so those captures must be treated separately from native mobile screenshots.

Initial observations to verify against fresh native captures:

1. The header is crowded on narrow layouts; the Import label may need a compact form.
2. Preset catalogue browsing consumes substantial vertical space and repeats prominent card actions.
3. Viewer toolbar controls compete visually with the 3D model on small screens.
4. The catalogue/sample content feels visually separated from the main viewer workflow.
5. Theme switching was not visible in the supplied captures; an appearance control was requested.

These are screenshot-based observations, not measured defects. Recheck them after each relevant implementation.

## Audit findings log

| ID      | Finding                                                                    | Severity | Evidence                                                                                    | Status                                                                                             | Fix / retest                                                                                                      |
| ------- | -------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| UIQ-001 | Theme selection absent from screenshots; add accessible appearance control | High     | User screenshots; initial screenshot review                                                 | In progress — Dark / Light / System; current-head CI and rendered review pending                   | Verify persistence, OS changes, storage fallback, contrast and mobile fit                                         |
| UIQ-002 | Catalogue cards and repeated actions make browsing vertically long         | High     | User screenshots; visual observation                                                        | Open                                                                                               | Compact cards, preview, category filter, sorting and clear primary/secondary actions                              |
| UIQ-003 | Header density at phone widths                                             | Medium   | User screenshots; desktop-site captures separated from native mobile evidence               | Automated responsive screenshots reviewed in run #401 at 320–1728px; no viewport clipping observed | Retain compact header and verify appearance menu at 320/360/390px                                                 |
| UIQ-004 | Viewer toolbar competes with canvas on narrow screens                      | Medium   | PR #93 run #407 responsive captures at 320px and 390px; top controls and orbit hint crowded | In progress in PR #94; bounding-box regression added at 320/360/390px                              | Separate camera/specialist rows, move technical labels below controls and keep orbit hint clear of bottom actions |
| UIQ-005 | Catalogue/sample content visual separation                                 | Medium   | User screenshots                                                                            | Open; needs usability review                                                                       | Improve hierarchy and relationship to Explore workflow                                                            |
| UIQ-006 | Preset-card actions wrap across multiple lines in narrow action columns    | Medium   | PR #92 run #401 responsive screenshots at 1024 and 1440px                                   | Open                                                                                               | Keep Open primary; reflow Download and Save offline as compact secondary actions without shrinking touch targets  |

## Verification log

Add entries with date, commit/PR, device or viewport, test performed, result and evidence link. Do not write “passed” without an actual observed result.

| Date       | Commit / PR        | Evidence class | Test                                                                       | Result                        | Evidence                                                           |
| ---------- | ------------------ | -------------- | -------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| 2026-12-13 | Main before PR #72 | Automated      | Main verification run #269                                                 | Passed                        | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072559 |
| 2026-12-13 | Main before PR #72 | Deployment     | GitHub Pages deployment #153                                               | Passed                        | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143072581 |
| 2026-12-13 | PR #72             | Automated      | Theme toggle implementation and new persistence/mobile-header E2E coverage | Pending at documentation time | https://github.com/leenusdarnal/MeshSpace/actions/runs/49143979445 |

## Manual review checklist

- [ ] Review native 390px layout; do not substitute desktop-site-mode screenshots.
- [ ] Review tablet and desktop widths at 768, 1440 and 1728px.
- [ ] Review Explore, My Models, Inspect, Measure, Clip and import-feedback states.
- [ ] Review light, dark and system appearance modes.
- [ ] Check 44px touch targets for frequently used controls.
- [ ] Check no horizontal overflow and no overlapping panels.
- [ ] Test keyboard navigation, visible focus and Escape behaviour.
- [ ] Test screen-reader names, state announcements and heading hierarchy.
- [ ] Test contrast in both themes.
- [ ] Test reduced-motion preference.
- [ ] Test theme persistence and storage-unavailable fallback.
- [ ] Test private model save/reopen/remove and offline behaviour.
- [ ] Profile representative small/medium/large models on the physical Android device.
- [ ] Verify deployed GitHub Pages paths under `/MeshSpace`.

## Updating this audit

For every issue, include:

- A stable finding ID.
- Severity and concise user impact.
- Screenshot or reproducible test evidence.
- Whether the evidence is native mobile, desktop-site mode, desktop, automated or physical-device.
- Fix PR/commit and retest result.
- Remaining limitations or deferred work.

Never mark a finding closed solely because code was changed. Close it after the relevant rendered state or regression test is reviewed.
