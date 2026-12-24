import { readdirSync } from 'node:fs';
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const FEATURES = readdirSync(new URL('./src/features', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);

/** Folders, not import texts, so aliases, relative paths and dynamic imports are all covered. */
const zone = (target, from, message, except = []) => ({
  target: `./src/${target}`,
  from: from.map((folder) => `./src/${folder}`),
  message,
  ...(except.length ? { except } : {}),
});

const ZONES = [
  zone('shared', ['app', 'features', 'server'], 'Shared code knows no feature, route or server code.'),
  zone('shared/domain', ['shared/ui', 'shared/http'], 'Domain code knows no network and no UI.'),
  zone('shared/lib', ['shared/ui', 'shared/http'], 'Helpers know no network and no UI.'),
  zone('features', ['app', 'server'], 'Only the app layer composes routes and server code.'),
  zone('server', ['app', 'features', 'shared/ui'], 'Server code knows no screen and no feature.'),
  zone('server/digid', ['server/signing'], 'The DIGID client does not know who uses it.'),
  zone('app/api', ['features', 'shared/ui'], 'Routes use server code, not features.'),
  ...FEATURES.flatMap((name) => {
    const own = `features/${name}`;
    return [
      zone(own, ['features'], 'Features do not import each other. Compose them in src/app.', [`./${name}`]),
      zone(`${own}/data`, [`${own}/components`, 'shared/ui'], 'Data code knows no UI.'),
      zone(
        `${own}/domain`,
        [`${own}/components`, `${own}/data`, 'shared/ui', 'shared/http'],
        'Domain code knows no network and no UI.',
      ),
    ];
  }),
];

const forbidPackages = (message, ...group) => ({
  'no-restricted-imports': ['error', { patterns: [{ group, message }] }],
});
const UI_PACKAGES = [
  'react',
  'react-dom',
  'react-hook-form',
  '@hookform/*',
  '@tanstack/*',
  'lucide-react',
  'sonner',
];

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
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts'],
    rules: { 'import/no-restricted-paths': ['error', { zones: ZONES }] },
  },
  {
    files: ['src/shared/{domain,lib}/**', 'src/features/*/domain/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      ...forbidPackages('Domain code stays free of frameworks.', ...UI_PACKAGES, 'next', 'next/*'),
      'no-restricted-globals': ['error', 'fetch'],
    },
  },
  {
    files: ['src/server/**'],
    rules: forbidPackages('Server code knows no screen.', ...UI_PACKAGES),
  },
  { files: ['src/server/**'], rules: { 'no-console': ['error', { allow: ['error'] }] } },
  globalIgnores(['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**']),
]);
