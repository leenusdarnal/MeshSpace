# MeshSpace

**Your 3D workspace.** Explore, rotate and inspect 3D models from a phone, tablet or desktop browser.

MeshSpace is a mobile-first, local-first 3D model viewer built with SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS, Three.js and Threlte. The first sample is a dimensioned gold bangle, but the application is designed for arbitrary 3D objects.

## Current capabilities

- Touch-first 3D viewport with orbit, pinch zoom, auto-rotation and camera reset.
- Import GLB, GLTF, OBJ and STL files up to 80 MB each.
- Keep imported models in an IndexedDB library on the current browser/device.
- Search and remove locally saved models.
- Installable PWA shell and basic offline access to the application shell and bundled sample.
- Responsive interface, keyboard-focus styling and reduced-motion support.

### Format limitations

- GLB is the recommended interchange format.
- GLTF is supported for self-contained files; external textures and linked buffers are not packaged automatically in this first slice.
- OBJ loads geometry from the OBJ file. Separate MTL/material sidecars are not imported yet.
- STL is shown with a neutral default material; file-provided colours are not currently preserved.
- FBX and STEP are not supported for direct in-browser rendering yet. STEP needs a dedicated CAD parser/conversion pipeline.

See [format support](docs/MODEL-FORMATS.md) for the explicit capability matrix.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Commit the generated `package-lock.json` after the first successful install so subsequent installs can use `npm ci` consistently.

## Verification

```bash
npm test
npm run check
npm run build
```

Or run all three with `npm run verify`.

## GitHub Pages

The repository is configured for static deployment at `https://leenusdarnal.github.io/MeshSpace/`. The Pages workflow derives the base path from the GitHub Pages configuration, builds a static site and deploys it through GitHub Actions.

One-time setup: in **Settings → Pages**, set the build source to **GitHub Actions**. The first deployment runs after the workflow is enabled and a commit lands on `main`; verify the actual workflow and Pages environment before treating the site as live.

## Privacy and storage

MeshSpace does not upload imported model files. User imports are saved in IndexedDB for the current browser origin and device profile. Browser storage can be cleared by the user or evicted by the browser; keep original files elsewhere. The built-in sample model is served as a static public asset.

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

MeshSpace follows the [ForgeKit project starter guide](https://github.com/leenusdarnal/ForgeKit/blob/main/docs/PROJECT-STARTER-GUIDE.md) and its [Make No Mistakes Standard](https://github.com/leenusdarnal/ForgeKit/blob/main/docs/MAKE-NO-MISTAKES.md).
