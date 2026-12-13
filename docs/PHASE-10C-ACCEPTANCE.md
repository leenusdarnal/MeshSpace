# Phase 10C — Device, performance and release acceptance

## Automated responsive evidence

The verification workflow now exercises the production build at these CSS viewport sizes:

| Profile | Viewport | Automated evidence |
| --- | ---: | --- |
| Mobile | 390 × 844 | Canvas and key workspace regions visible; no horizontal overflow |
| Tablet | 768 × 900 | Canvas and key workspace regions visible; no horizontal overflow |
| Desktop | 1440 × 1000 | Canvas and key workspace regions visible; no horizontal overflow |
| Wide desktop | 1728 × 1100 | Canvas and key workspace regions visible; no horizontal overflow |

The browser test also captures the mobile measurement + clipping state. PNGs are uploaded as the `meshspace-responsive-acceptance` workflow artifact and retained for seven days. These are Chromium software-rendered screenshots, not physical-device screenshots or proof of GPU-specific behavior.

## Physical Android acceptance — pending

Do not mark these checks complete without recording the actual device, Android version, browser version and date.

- [ ] Install MeshSpace from the deployed GitHub Pages origin using the browser's supported install flow.
- [ ] Confirm the installed app launches in standalone display mode.
- [ ] Import a small GLB and confirm it is saved in the device-local library.
- [ ] Reopen the saved model after force-closing and relaunching the app.
- [ ] Enable airplane mode; confirm the app shell and saved personal model reopen.
- [ ] Confirm a selected offline preset opens while offline and can be removed independently.
- [ ] Check orbit, zoom, camera presets, measurement and clipping on touch.
- [ ] Record device model, Android version, browser version, date, result and any defects here.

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
