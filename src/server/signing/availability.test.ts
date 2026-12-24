import { afterEach, expect, it, vi } from 'vitest';
import { readSigningConfig } from './availability';

const COMPLETE = {
  DIGID_BASE_URL: 'https://pruebas.digidmexico.com.mx',
  DIGID_CLIENT_ID: '7',
  DIGID_TOKEN: 'secret-token',
};
const useEnvironment = (values: Record<string, string>) =>
  Object.entries({ ...COMPLETE, ...values }).forEach(([name, value]) => vi.stubEnv(name, value));

afterEach(() => vi.unstubAllEnvs());

const LOCAL = 'localhost:3000';

it('signs only against the sandbox', () => {
  useEnvironment({});
  expect(readSigningConfig(LOCAL)).toMatchObject({ clientId: 7 });
  useEnvironment({ DIGID_BASE_URL: 'https://digidmexico.com.mx' });
  expect(readSigningConfig(LOCAL)).toBeNull();
});

it.each(['yuntox.example', 'localhost.evil.example', '192.168.1.20:3000', '', null])(
  'stays off for people who open %s',
  (host) => {
    useEnvironment({});
    expect(readSigningConfig(host)).toBeNull();
  },
);

it('stays off when the site has a public address, whatever the request says', async () => {
  useEnvironment({ NEXT_PUBLIC_SITE_URL: 'https://yuntox.example' });
  vi.resetModules();
  const published = await import('./availability');
  expect(published.readSigningConfig(LOCAL)).toBeNull();
});

it.each(Object.keys(COMPLETE))('stays off, without failing, when %s is missing', (name) => {
  useEnvironment({ [name]: '' });
  expect(readSigningConfig(LOCAL)).toBeNull();
});
