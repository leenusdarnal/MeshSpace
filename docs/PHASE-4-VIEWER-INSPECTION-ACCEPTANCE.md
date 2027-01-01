# Phase 4 — Viewer controls and inspection acceptance

**Status:** Automated acceptance is defined and covered by unit and Playwright regression tests. The viewer supports camera presets, model/mesh inspection, straight-line surface distance, three-point angles, world-axis clipping and PNG viewport export.

## Functional acceptance

- Camera presets expose selected state and retain the active model.
- Model inspector reports world-space dimensions and mesh/material/vertex/triangle counts.
- Geometry counts respect the active BufferGeometry draw range and material groups.
- Mesh visibility supports per-mesh toggling, Show all, Hide all and search.
- Distance measurement uses two ray-picked visible triangle-mesh surface points and supports mm/cm/in for glTF millimetre working units; OBJ/STL remain source units.
- Angle measurement uses three ray-picked points and reports the smaller angle at point B in degrees.
- Measurement clear/resume and mode changes keep the measurement state predictable.
- X/Y/Z clipping controls update the world-space clipping plane, support offset/centre and restore original material clipping state when closed.
- PNG export produces a downloadable PNG with a valid PNG signature.
- Desktop and mobile viewer controls retain keyboard semantics and minimum touch target sizing.

## Accuracy boundaries

- Measurements are straight-line distances between picked triangle-mesh surface points, not geodesic surface paths, native CAD edges, B-rep measurements or tolerance-certified engineering dimensions.
- The angle is the smaller 0–180 degree angle A–B–C at the second point.
- glTF working dimensions are converted from metres to millimetres. OBJ/STL files do not standardize units and are displayed in source units.
- Clipping hides geometry on one side of a world-space plane. It does not create a closed/watertight cut cap or modify source model geometry.
- PNG export captures the current rendered viewport, not the surrounding application panels or an editable model file.

## Verification

Unit coverage includes distance conversion/formatting, invalid and extreme angle coordinates, world-space inspector bounds, draw-range/group-aware geometry counts and viewer layout bounds. Playwright coverage includes camera preset state, CAD view, distance/angle tool selection, X/Y/Z clipping controls, clipping close/reset, mobile tool sheet behavior, model inspector actions and PNG export output.

Physical-device visual accuracy, complex-model interaction latency, manual keyboard/screen-reader review and tolerance validation remain outside hosted CI and are tracked in Phase 10C/10D. Automated test evidence must not be represented as certified CAD accuracy.

**Exit decision:** Phase 4 automated implementation and acceptance are complete when the current branch passes the complete CI workflow. Physical-device and manual acceptance remain explicitly separate.
