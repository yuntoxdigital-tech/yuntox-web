import { expect, it } from 'vitest';
import nextConfig from '../next.config';
import { config } from './proxy';

it('gives the link of a guarantor the same headers and encoding guard as the other links', async () => {
  const headers = (await nextConfig.headers?.()) ?? [];
  const of = (source: string) => headers.find((entry) => entry.source === source)?.headers;
  expect(of('/aval/:path*')).toEqual(of('/pay/:path*'));
  expect(of('/aval/:path*')).toContainEqual({ key: 'Cache-Control', value: 'no-store' });
  expect(config.matcher).toContain('/aval/:path*');
});
