import { loadEnvFile } from 'node:process';
import { mergeConfig } from 'vitest/config';
import base from './vitest.config';

loadEnvFile('.env');

/** Separate from `pnpm test`, because it needs credentials and creates documents in DIGID's sandbox. */
export default mergeConfig(
  { ...base, test: { environment: 'node' } },
  { test: { include: ['src/**/*.sandbox.ts'], fileParallelism: false } },
);
