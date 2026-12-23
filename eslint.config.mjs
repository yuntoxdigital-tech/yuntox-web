import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const FEATURES = ['agreements', 'auth', 'profile', 'signing', 'simulator'];

const forbid = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const noDeepRelative = { group: ['../../*'], message: 'Use the @/ alias to leave a feature folder.' };
const noServer = { group: ['**/server/**'], message: 'Server code is used from src/app only.' };
const noUi = { group: ['../components/*', '@/shared/ui/*'], message: 'Data and domain code know no UI.' };
const noApp = { group: ['@/app/*'], message: 'Only the app layer composes routes.' };
const noFramework = {
  group: [
    'react',
    'react-dom',
    'next',
    'next/*',
    '@tanstack/*',
    '@hookform/*',
    'react-hook-form',
    'sonner',
    '**/server/**',
    '**/features/**',
    '**/shared/ui/**',
    '**/shared/http/**',
    '../components/*',
    '../data/*',
  ],
  message: 'Domain code stays free of frameworks, network and UI.',
};
const siblingsOf = (feature) => ({
  group: FEATURES.filter((name) => name !== feature).map((name) => `@/features/${name}/*`),
  message: 'Features do not import each other. Compose them in src/app.',
});

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    rules: {
      complexity: ['error', 12],
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 280, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 4],
      'no-console': 'error',
      eqeqeq: 'error',
      'no-nested-ternary': 'error',
      'import/no-cycle': 'error',
      'react/no-multi-comp': ['error', { ignoreStateless: false }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  {
    files: ['src/shared/**'],
    rules: forbid(noApp, {
      group: ['**/features/**', '**/server/**'],
      message: 'Shared code knows no feature.',
    }),
  },
  ...FEATURES.flatMap((feature) => [
    {
      files: [`src/features/${feature}/**`],
      rules: forbid(noApp, noServer, noDeepRelative, siblingsOf(feature)),
    },
    {
      files: [`src/features/${feature}/data/**`],
      rules: forbid(noApp, noServer, noDeepRelative, noUi, siblingsOf(feature)),
    },
    {
      files: [`src/features/${feature}/domain/**`],
      ignores: ['**/*.test.ts'],
      rules: forbid(noApp, noDeepRelative, siblingsOf(feature), noFramework),
    },
  ]),
  {
    files: ['src/shared/domain/**', 'src/shared/lib/**'],
    rules: forbid(noApp, noFramework),
  },
  {
    files: ['src/server/**'],
    rules: forbid(noApp, {
      group: ['react', 'react-dom', '@tanstack/*', '**/features/**', '**/shared/ui/**', '**/app/**'],
      message: 'Server code knows no screen and no feature.',
    }),
  },
  { files: ['src/server/**'], rules: { 'no-console': ['error', { allow: ['error'] }] } },
  globalIgnores(['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
