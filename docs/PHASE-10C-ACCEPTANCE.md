> **Scope update — 1 January 2027:** This acceptance record includes historical catalogue references from before ADR 0005. The public catalogue and preset-specific offline cache are retired. Current mobile acceptance focuses on built-in sample designs, private IndexedDB models and the application shell.

# Phase 10C — Device, performance and release acceptance

## Automated responsive evidence

The verification workflow now exercises the production build at these CSS viewport sizes:

| Profile      |    Viewport | Automated evidence                                               |
| ------------ | ----------: | ---------------------------------------------------------------- |
| Mobile       |   390 × 844 | Canvas and key workspace regions visible; no horizontal overflow |
| Tablet       |   768 × 900 | Canvas and key workspace regions visible; no horizontal overflow |
| Desktop      | 1440 × 1000 | Canvas and key workspace regions visible; no horizontal overflow |
| Wide desktop | 1728 × 1100 | Canvas and key workspace regions visible; no horizontal overflow |

The browser test also captures the mobile measurement + clipping state. PNGs are uploaded as the `meshspace-responsive-acceptance` workflow artifact and retained for seven days. These are Chromium software-rendered screenshots, not physical-device screenshots or proof of GPU-specific behavior.

## Latest hosted acceptance evidence — 1 January 2027

The current main commit after PR #111 passed verification run [#53162425784](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784): 19 unit-test files / 199 tests, 46 Playwright tests passed (2 skipped), production dependency audit found 0 vulnerabilities, Svelte/type check reported 0 errors and 14 warnings, and the production build plus desktop/mobile/Axe browser suite passed. GitHub Pages deployment [#53162425833](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425833) completed successfully. Responsive screenshot artifact [#18409684770](https://github.com/leenusdarnal/MeshSpace/actions/runs/53162425784/artifacts/18409684770) records the automated acceptance captures.

A further Playwright change in the current release-acceptance PR adds four native-mobile screenshots: Plain Gold Bangle and Wrapped Gold Bangle in both Dark and Light themes. These are visual evidence for review, not an automated photometric brightness pass/fail test. The merged shared studio-lighting change in PR #111 raises the global environment intensity and balanced key/fill/rim baseline without altering the approved wristwatch pose or the bangle geometries/material definitions.

## Physical Android acceptance — partially verified

**Verified by user on 13 December 2026**

- Device: POCO X5 Pro.
- OS: Android 14.
- Browser: Brave for Android, latest version installed from Google Play Store.
- [x] Install MeshSpace from the deployed GitHub Pages origin using the browser's supported install flow.
- [x] Confirm the installed app launches in standalone display mode.
- [x] Confirm the installed app opens and is usable offline after installation (app-shell/offline navigation check).

The following extended device checks have not yet been reported and remain open:

- [ ] Import a small GLB and confirm it is saved in the device-local library.
- [ ] Reopen the saved model after force-closing and relaunching the app.
- [ ] Enable airplane mode; confirm the app shell and saved personal model reopen.
- [ ] Check orbit, zoom, camera presets, measurement and clipping on touch.

The three checked items are user-reported device results, not independently captured by hosted CI. Performance and manual accessibility checks remain separate acceptance work.

## Performance acceptance — pending

Use representative, legally distributable test models and a physical mid-range Android device. Record the exact fixture names and byte sizes; do not infer memory or frame-rate values from desktop CI.

For each GLB, self-contained GLTF, OBJ and STL fixture, record:

- Source file size and geometry counts (meshes, vertices and triangles).
- Time from selecting the file to a usable model in the viewer.
- Whether the interface remains responsive during parsing.
- Approximate frame pacing during orbit and zoom, including visible stutter.
- Whether cancellation, invalid input and a subsequent valid import recover without losing the active model.
- Device/browser details, repeated-run method and any limitations in the measurement method.

## Manual accessibility and release checks — pending

- [ ] Keyboard-only navigation and visible focus review.
- [ ] Screen-reader labels and live announcements review.
- [ ] Contrast review for enabled, disabled, hover and focus states.
- [ ] Reduced-motion behavior review.
- [ ] Confirm deployed asset, manifest, worker and service-worker URLs resolve under `/MeshSpace`.
- [ ] Verify the production deployment after the merge commit.

## Evidence boundary

CI confirms the automated Chromium checks only. It does not certify physical Android installation, standalone behavior, mobile GPU performance, screen-reader compatibility or real-world low-memory recovery. Keep those items open until evidence is recorded above.

## Latest hosted acceptance evidence — 13 December 2026

The Phase 8 hardening PR #43 was merged as commit `b8caa575e4511256f7f0bcee6998d9b0324850a7`. The post-merge verification workflow [#49097063859](https://github.com/leenusdarnal/MeshSpace/actions/runs/49097063859) passed catalog validation, unit/type checks, Chromium installation, production build, desktop/mobile/accessibility browser tests and responsive screenshot upload. The GitHub Pages deployment [#49097063875](https://github.com/leenusdarnal/MeshSpace/actions/runs/49097063875) also succeeded.

This confirms hosted Chromium and deployment checks only. It does not close the physical Android, representative-device benchmark or manual accessibility items above.

## Latest hosted acceptance evidence — 13 December 2026

PR #48 cleared the bound viewport reactivity warning and four unused CSS selector warnings. Svelte check reported **0 errors and 0 warnings** in PR verification [#49101210863](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101210863). Its merge commit passed main verification [#49101478556](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101478556) and GitHub Pages deployment [#49101478525](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101478525).

PR #49's post-merge Pages deployment [#49101879813](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101879813) also completed successfully. The corresponding post-merge main verification [#49101879788](https://github.com/leenusdarnal/MeshSpace/actions/runs/49101879788) was still running when this evidence was recorded.

PR #58's skinned-model resource disposal passed full PR verification [#49119383086](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119383086). Its merge commit `0c9f350922c2a81b7e7501656312916b75550062` passed post-merge main verification [#49119715983](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119715983) and GitHub Pages deployment [#49119716004](https://github.com/leenusdarnal/MeshSpace/actions/runs/49119716004).

Basic physical Android PWA installation, standalone launch and offline app-shell reopening were user-verified on POCO X5 Pro / Android 14 / Brave for Android (latest Play Store version) on 13 December 2026. Extended personal saved-model offline behavior, low-memory recovery, representative-device benchmarks and manual assistive-technology checks remain pending; hosted Chromium evidence does not substitute for them.

## Latest physical-device and deployment evidence — 13 December 2026

PR #60 records the user's successful Android PWA smoke checks on POCO X5 Pro / Android 14 / Brave for Android: installation, standalone launch and offline app-shell reopening. The PR passed the complete verification workflow [#49122489190](https://github.com/leenusdarnal/MeshSpace/actions/runs/49122489190) and merged as commit `2eae89a4b93a4043bdffeb4ec3bf0a25d8fe0021`. Its GitHub Pages deployment [#49124481241](https://github.com/leenusdarnal/MeshSpace/actions/runs/49124481241) succeeded. The post-merge main verification [#49124481259](https://github.com/leenusdarnal/MeshSpace/actions/runs/49124481259) was still running when this note was prepared.

These three basic checks do not close personal saved-model offline behavior, low-memory recovery, touch interaction, representative-device performance or manual accessibility acceptance.

## Personal-library offline browser regression — 13 December 2026

Merged PR #62 adds an automated browser assertion to the personal-library flow:

- Import a disposable private GLB and save it to IndexedDB.
- Open it from the device-local library while online.
- Disable network access in the browser context without reloading or closing the app.
- Select the same saved model again and verify the local-library success notice and model heading remain visible.
- Restore network access before removing the disposable fixture.

The complete PR verification workflow [#49126379132](https://github.com/leenusdarnal/MeshSpace/actions/runs/49126379132) passed, including unit/type checks, production build, desktop/mobile browser tests, accessibility checks and screenshot upload. PR #62 merged as commit `7051d9a16d7b02b464cd71f2a6a7e00f398487b1`.

**Evidence boundary:** this verifies the IndexedDB read path under network loss while the application is already loaded. It does not verify service-worker app-shell recovery after a force-close/relaunch, airplane-mode startup on Android, public preset offline behavior (retired), or low-memory recovery. Those physical-device checks remain open.

## Personal-model offline reload and local-first network regression — 13 December 2026

Merged PR #64 adds a controlled-offline browser regression: save a private GLB, wait for service-worker control, disable network access, reload the application shell and reopen the model from IndexedDB. The PR verification [#49131736058](https://github.com/leenusdarnal/MeshSpace/actions/runs/49131736058) passed; merge commit `bf46a7d8175afa67fd77fedb4f423433196d622d` passed post-merge main verification [#49133330682](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330682) and GitHub Pages deployment [#49133330670](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133330670).

Merged PR #65 adds a Playwright check that asserts no outbound POST, PUT or PATCH request is made while a private model is imported and saved. PR verification [#49133541395](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133541395) passed; merge commit `66056e4a565d5d630e1c6850e1ec0aaa2371b3f0` passed post-merge main verification [#49133945764](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945764) and GitHub Pages deployment [#49133945791](https://github.com/leenusdarnal/MeshSpace/actions/runs/49133945791).

These automated checks do not establish physical Android force-close/relaunch, airplane-mode cold start, or a formal guarantee against every possible data-exfiltration mechanism. Those checks remain open for device testing and broader security review.


## Latest responsive sample-viewer evidence — 1 January 2027

The Wrapped Gold Bangle narrow-screen sample-selection regression is fixed and merged:

- PR [#114](https://github.com/leenusdarnal/MeshSpace/pull/114) merged as `df85614495eca269501ee71fda2f661333883964`; related issue #113 is closed.
- The sample-specific camera framing is retained by Reset view. Selecting the sample returns the viewer to the visible area below the sticky header; the scroll offset uses the actual header height when controls wrap.
- The Playwright regression captures and checks 320, 360, 390 and 420 CSS-pixel widths. It asserts that the viewer card is below the measured sticky-header boundary.
- Current-head PR verification [#503](https://github.com/leenusdarnal/MeshSpace/actions/runs/53176872832) passed. The four responsive screenshots in [artifact #18417015777](https://github.com/leenusdarnal/MeshSpace/actions/runs/53176872832/artifacts/18417015777) were visually reviewed; the complete bangle is visible at all four widths.
- Post-merge verification [#504](https://github.com/leenusdarnal/MeshSpace/actions/runs/53177462586) and Pages deployment [#192](https://github.com/leenusdarnal/MeshSpace/actions/runs/53177462643) passed on the PR #114 merge commit.
- PR [#116](https://github.com/leenusdarnal/MeshSpace/pull/116) records this evidence in the roadmap and merged as `33157caec6ef907b6f194d33ebe634536ed53fb0`. Its complete current-head verification [#506](https://github.com/leenusdarnal/MeshSpace/actions/runs/53178575435) passed, including browser/accessibility tests and screenshot upload.

**Evidence boundary:** these are automated Chromium responsive captures and reviewed screenshots. They do not establish physical Android layout/GPU behavior, touch gesture quality, saved-model offline recovery, low-memory recovery, manual screen-reader/keyboard acceptance or device performance. The existing physical-device and manual accessibility checklists above remain open. Main verification [#507](https://github.com/leenusdarnal/MeshSpace/actions/runs/53179753933) and Pages deployment [#193](https://github.com/leenusdarnal/MeshSpace/actions/runs/53179753965) are post-PR #116 checks; record their final outcomes separately when completed.
