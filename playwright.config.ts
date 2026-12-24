import { defineConfig, devices } from '@playwright/test';

const PORT = 4517;
/** Fake API started by e2e/network.spec.ts. */
const API_PORT = 4599;
/** Fake DIGID started by e2e/signing.spec.ts. */
const DIGID_PORT = 4598;

export default defineConfig({
  testDir: './e2e',
  // Needs another build: see playwright.http.config.ts
  testIgnore: '**/http/**',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'es-MX',
    // Color checks must not run halfway through a transition.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    actionTimeout: 5_000,
    ...devices['Desktop Chrome'],
  },
  // Runs against the production build: `pnpm build` first.
  webServer: {
    command: `pnpm start --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    env: {
      API_BASE_URL: `http://localhost:${API_PORT}/api/v1`,
      DIGID_BASE_URL: `http://localhost:${DIGID_PORT}`,
      DIGID_CLIENT_ID: '1',
      DIGID_TOKEN: 'fake',
    },
  },
});
