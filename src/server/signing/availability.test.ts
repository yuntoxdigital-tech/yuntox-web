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

it('signs only against the sandbox', () => {
  useEnvironment({});
  expect(readSigningConfig()).toMatchObject({ clientId: 7 });
  useEnvironment({ DIGID_BASE_URL: 'https://digidmexico.com.mx' });
  expect(readSigningConfig()).toBeNull();
});

it.each(Object.keys(COMPLETE))('stays off, without failing, when %s is missing', (name) => {
  useEnvironment({ [name]: '' });
  expect(readSigningConfig()).toBeNull();
});
