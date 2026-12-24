import 'server-only';
import { IS_DEMO } from '@/shared/config/env';
import { readDigidConfig, type DigidConfig } from '../digid/config';

/** Localhost is the fake DIGID of the end-to-end tests. */
const TEST_HOSTS = ['pruebas.digidmexico.com.mx', 'localhost'];

/**
 * Test signatures only, on any domain where the DIGID variables are set. The demo has no real accounts, so
 * whoever opens the site can use them. Real signatures need accounts and permissions per person, which belong
 * to the YUNTOX API.
 */
export function readSigningConfig(): DigidConfig | null {
  const { DIGID_BASE_URL, DIGID_CLIENT_ID, DIGID_TOKEN } = process.env;
  if (!IS_DEMO || !DIGID_BASE_URL || !DIGID_CLIENT_ID || !DIGID_TOKEN) return null;
  const config = readDigidConfig();
  return TEST_HOSTS.includes(new URL(config.baseUrl).hostname) ? config : null;
}
