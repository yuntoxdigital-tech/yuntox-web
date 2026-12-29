import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** The same browser and server, for a build made with NEXT_PUBLIC_API_MODE=http. */
export default defineConfig(base, {
  testDir: './e2e/http',
  testIgnore: [],
  // Every spec starts its own fake API on the same port.
  workers: 1,
});
