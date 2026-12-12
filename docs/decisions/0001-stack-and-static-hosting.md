# 0001 — SvelteKit 3 and GitHub Pages

- Status: Accepted
- Date: 2026-12-12

## Context

The product needs an interactive browser UI, WebGL rendering and low-cost public hosting. The owner selected SvelteKit 3, Tailwind CSS and GitHub Pages, with ForgeKit as the engineering process reference.

## Decision

Use SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 and Three.js. Use `@sveltejs/adapter-static` to publish static assets to GitHub Pages.

## Consequences

- The application must remain compatible with static generation.
- The GitHub Pages base path must be set to `/MeshSpace` in production.
- Features needing server runtime are out of scope until hosting architecture is deliberately revisited.
- Verify framework and plugin compatibility against official documentation when dependencies change.

Reference: [ForgeKit Stack Selection](https://github.com/leenusdarnal/FORGEKIT/blob/main/docs/STACK-SELECTION.md).
