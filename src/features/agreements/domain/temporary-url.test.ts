import { expect, it } from 'vitest';
import { isProviderPage, isTemporaryUrl, storageOriginOf } from './temporary-url';

const SITE = 'https://yuntox.example';
const STORAGE = 'https://files.example';

it.each([
  [true, `${STORAGE}/a?signature=1`],
  [false, 'https://other.example/a'],
  [false, 'https://files.example.evil.example/a'],
  [false, 'http://files.example/a'],
  [false, 'https://user:secret@files.example/a'],
  [false, `${SITE}/api/bff/agreements`],
  [false, 'http://localhost:4599/a'],
  [false, 'javascript:alert(1)'],
  [false, 'data:text/html,<p>'],
  [false, '/relative'],
])('takes an address of the configured storage only: %s %s', (expected, url) => {
  expect(isTemporaryUrl(url, STORAGE)).toBe(expected);
});

it('takes nothing while no storage is configured', () => {
  expect(isTemporaryUrl(`${STORAGE}/a`, null)).toBe(false);
});

it.each([
  [STORAGE, `${STORAGE}/bucket`, SITE, false],
  ['http://localhost:4599', 'http://localhost:4599', 'http://localhost:3000', false],
  ['http://localhost:4599', 'http://localhost:4599', SITE, true],
  [null, 'http://localhost:4599', SITE, false],
  [null, 'http://files.example', SITE, true],
  [null, SITE, SITE, false],
  [null, '*', SITE, false],
  [null, undefined, SITE, false],
])('reads the storage origin %s from %s', (expected, configured, site, isDevelopment) => {
  expect(storageOriginOf(configured, site, isDevelopment)).toBe(expected);
});

it.each([
  [true, 'https://checkout.stripe.com/c/pay/1'],
  [false, 'https://stripe.com.evil.example/pay'],
  [false, 'https://notstripe.com/pay'],
  [false, 'http://checkout.stripe.com/pay'],
])('goes to the provider page only: %s %s', (expected, url) => {
  expect(isProviderPage(url)).toBe(expected);
});
