import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173/MeshSpace/';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader'] },
    ...devices['Desktop Chrome']
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    // SvelteKit's paths.base controls generated URLs; Vite preview needs its
    // own --base so the static output is actually served at the Pages subpath.
    command: 'npm run preview -- --host 127.0.0.1 --base /MeshSpace/',
    url: 'http://127.0.0.1:4173/MeshSpace/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
