import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const FEATURES = ['agreements', 'auth', 'profile', 'simulator'];

const forbid = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const noApp = { group: ['@/app/*'], message: 'Only the app layer composes routes.' };
const noFramework = {
  group: [
    'react',
    'react-dom',
    'next',
    'next/*',
    '@tanstack/*',
    '@/server/*',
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
    rules: forbid(noApp, { group: ['@/features/*', '@/server/*'], message: 'Shared code knows no feature.' }),
  },
  ...FEATURES.flatMap((feature) => [
    { files: [`src/features/${feature}/**`], rules: forbid(noApp, siblingsOf(feature)) },
    {
      files: [`src/features/${feature}/domain/**`],
      ignores: ['**/*.test.ts'],
      rules: forbid(noApp, siblingsOf(feature), noFramework),
    },
  ]),
  {
    files: ['src/shared/domain/**', 'src/shared/lib/**'],
    rules: forbid(noApp, noFramework, { group: ['@/features/*'] }),
  },
  globalIgnores(['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
