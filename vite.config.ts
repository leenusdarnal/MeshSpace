import process from 'node:process';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const configuredBase = process.env.BASE_PATH ?? '';
if (configuredBase !== '' && !configuredBase.startsWith('/')) {
  throw new Error('BASE_PATH must be empty or start with a forward slash.');
}
const basePath = configuredBase as '' | `/${string}`;

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts']
  },
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter({ fallback: '404.html' }),
      paths: {
        base: process.argv.includes('dev') ? '' : basePath
      }
    })
  ]
});
