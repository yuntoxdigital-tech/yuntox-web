import { expect, it } from 'vitest';
import config from '../../../next.config';

const rules = async () => (await config.headers?.()) ?? [];
/** What a path ends up with: later entries win. */
const headersOf = async (source: string) =>
  Object.fromEntries(
    (await rules())
      .filter((rule) => rule.source === '/:path*' || rule.source === source)
      .flatMap(({ headers }) => headers.map(({ key, value }) => [key, value])),
  );

it.each(['/login', '/register/:path*', '/recover/:path*', '/i/:token', '/pay/:path*', '/aval/:path*'])(
  'sends no referrer from %s and does not keep it',
  async (source) => {
    expect(await headersOf(source)).toMatchObject({
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    });
  },
);

it('runs only the scripts of the site, without eval in production', async () => {
  const policy = (await headersOf('/login'))['Content-Security-Policy'] ?? '';
  expect(policy.split('; ')).toContain("script-src 'self' 'unsafe-inline'");
});
