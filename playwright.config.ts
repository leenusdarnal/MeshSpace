import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173/MeshSpace/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  // WebGL + mobile emulation is memory-intensive on GitHub-hosted runners.
  // Keep CI contexts sequential to avoid Chromium context-creation races.
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader'] },
    ...devices['Desktop Chrome']
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile-chromium',
      grep: /@mobile/,
      use: { ...devices['Pixel 7'], deviceScaleFactor: 1 }
    }
  ],
  webServer: {
    // Serve the adapter-static output under the same subpath used by GitHub Pages.
    // Vite preview resets SvelteKit's internal base, so a small static server is used.
    command: 'node e2e/serve-pages-preview.mjs',
    url: 'http://127.0.0.1:4173/MeshSpace/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
