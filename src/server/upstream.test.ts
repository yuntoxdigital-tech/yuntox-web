import { expect, it } from 'vitest';
import { relay } from './upstream';

const relayed = async (type: string) =>
  (await relay(new Response('<b>x</b>', { headers: { 'Content-Type': type } }))).headers.get('content-type');

it('never serves an answer of the API as a page', async () => {
  expect(await relayed('text/html')).toBe('application/json');
  expect(await relayed('image/svg+xml')).toBe('application/json');
  expect(await relayed('application/problem+json')).toBe('application/problem+json');
});
