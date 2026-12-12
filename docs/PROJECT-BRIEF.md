# Project brief

## Problem

People need a simple way to open and inspect 3D models from a phone, tablet or desktop browser without first installing a desktop CAD or modelling application.

## Users and primary journey

A user opens MeshSpace, chooses or drops a supported 3D model, then rotates, zooms and frames the object in a responsive viewer.

## Goals

- Make 3D viewing approachable on touch and pointer devices.
- Support common interchange formats with honest format limitations.
- Keep model files on the user's device by default.
- Provide a fast, low-cost static deployment on GitHub Pages.
- Keep the product model-agnostic.

## Non-goals for the first release

- Full CAD authoring or mesh editing.
- STEP/CAD kernel processing.
- Cloud accounts, upload endpoints or shared storage.
- Guaranteed support for every extension of GLTF, OBJ or STL.
- Professional metrology certification.

## Constraints and success criteria

- Use SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js as the approved starting stack.
- Work on modern mobile browsers and desktop browsers with WebGL support.
- Keep each imported file at or below the initial 80 MB client-side limit.
- Publish a static site to GitHub Pages at the repository subpath.
- Core user journey must pass automated checks and manual mobile QA before release.

## Status

This brief defines the intended outcome. It does not imply that every goal has been implemented.
