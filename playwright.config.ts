import { defineConfig } from '@playwright/test';

// BASE_PATH mirrors the Astro build base ("/" or "/nukuvv-design/").
const base = (process.env.BASE_PATH ?? '/').replace(/\/?$/, '/');

export default defineConfig({
  testDir: 'tests',
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321',
    url: `http://localhost:4321${base}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { SITE_URL: process.env.SITE_URL ?? 'https://example.test' },
  },
  use: { baseURL: `http://localhost:4321${base}` },
});
