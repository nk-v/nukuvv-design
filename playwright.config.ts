import { defineConfig } from '@playwright/test';

// BASE_PATH mirrors the Astro build base ("/" or "/nukuvv-design/").
const base = (process.env.BASE_PATH ?? '/').replace(/\/?$/, '/');

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4321);
const baseURL = `http://127.0.0.1:${port}${base}`;

export default defineConfig({
  testDir: 'tests',
  webServer: {
    command: `npm run build && npm run preview -- --ignore-lock --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    timeout: 120_000,
  },
  use: { baseURL },
});
