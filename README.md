# MeshSpace

**Your 3D workspace.** Explore, rotate and inspect 3D models from a phone, tablet or desktop browser.

MeshSpace is a mobile-first, browser-based 3D viewer. The initial UI uses SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js. The initial scene opens with a single wrapped-gold bangle reconstructed from the supplied product photograph. It has one rounded circular hoop and four clusters of three thick raised wrap strands, with only hairline gaps between neighbouring strands, a polished physical gold material and studio-style lighting. The default wrapped-bangle view uses a near-front three-quarter camera angle, remains still until auto-rotation is enabled, and places the floor grid just below the model. The original plain gold bangle remains available as a separate starter design. The product remains a general-purpose viewer for other 3D models.

## Current implementation

- Responsive viewer shell with a Three.js viewport.
- Orbit, zoom, bounded orthographic zoom, camera reset and isometric/top/front/right view presets.
- Two selectable built-in starter designs: the original plain gold bangle and a single wrapped-gold bangle reconstructed from the reference photograph.
- Two-point surface distance and three-point angle measurement. GLB/GLTF distance readouts use millimetres (with mm/cm/in display options), while OBJ/STL remain explicitly labelled in source units.
- Adjustable X/Y/Z clipping plane for interior inspection. The clipping tool hides one side of the plane and does not generate closed section caps.
- Export the rendered viewport as a PNG snapshot.
- Touch-friendly inspection controls and reduced-motion-aware default rotation.
- Import and display of GLB, GLTF, OBJ and STL files (80 MB per file limit). GLB/GLTF imports use the Meshopt decoder for `EXT_meshopt_compression` geometry.
- Drag-and-drop import.
- Save imported models to a device-local IndexedDB library and reopen or remove saved entries.
- Inspect model bounds, mesh, material, vertex and triangle counts. Browse mesh objects and show or hide individual meshes, or restore all visibility. GLB/GLTF dimensions are converted from metres to millimetres; OBJ/STL dimensions retain their source units because those formats do not standardize units.
- Models are processed in the browser. Model files are not uploaded to a MeshSpace server.
- Installable PWA with a versioned offline application shell. The manifest includes 192×192 and 512×512 PNG icons plus an SVG fallback. After the first successful online visit and service-worker activation, the workspace and app assets can be reopened offline.
- Saved models remain in the device-local IndexedDB library and can be reopened offline in the same browser profile. Offline support is not a backup; browser storage can still be cleared or evicted.
- Browser storage is scoped to this site and browser profile, may be cleared or evicted, and is not a backup. Keep original files elsewhere.

## Format limitations

- GLB is the recommended format for a self-contained model.
- GLTF is accepted only when buffers and URI-based images are embedded. External .bin buffers and texture URLs are rejected; export as GLB instead.
- OBJ geometry is supported. Separate MTL/material sidecars are not loaded yet.
- STL is displayed with a neutral material; file-provided colours are not preserved.
- STEP/STP and FBX are not supported for direct in-browser rendering. Export CAD solids to GLB, STL or OBJ first.

See [format support](docs/MODEL-FORMATS.md) for the capability matrix and known limitations. See [PWA and offline behavior](docs/PWA-OFFLINE.md) for caching boundaries and verification steps.

## Run locally

Requirements: Node.js 22.17 or newer and npm.

```bash
npm install
npm run dev
```

After the first successful install, commit the generated `package-lock.json` so future CI installs can use `npm ci`.

## Verification

```bash
npm run check
npm run build
npm run verify
```

## GitHub Pages

The deployment workflow builds the static site with the repository base path `/MeshSpace` and deploys the `build/` directory to GitHub Pages.

One-time setup: in **Settings → Pages**, choose **GitHub Actions** as the build and deployment source. The deployment is complete only after the workflow and Pages environment show success.

Expected URL: https://leenusdarnal.github.io/MeshSpace/

## Project guidance

- [Project brief](docs/PROJECT-BRIEF.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Format support](docs/MODEL-FORMATS.md)
- [Threat model](docs/THREAT-MODEL.md)
- [Decision records](docs/decisions/)
- [Contributor guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Agent instructions](AGENTS.md)

MeshSpace uses [ForgeKit](https://github.com/leenusdarnal/FORGEKIT) as its engineering reference. Contributors must follow the [Project Starter Guide](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/PROJECT-STARTER-GUIDE.md), [Make No Mistakes Standard](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/MAKE-NO-MISTAKES.md) and [Quality Gates](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/QUALITY-GATES.md).
