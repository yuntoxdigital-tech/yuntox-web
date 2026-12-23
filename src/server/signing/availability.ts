import 'server-only';
import { IS_DEMO } from '@/shared/config/env';
import { readDigidConfig, type DigidConfig } from '../digid/config';

/** Localhost is the fake DIGID of the end-to-end tests. */
const TEST_HOSTS = ['pruebas.digidmexico.com.mx', 'localhost'];

/**
 * Test signatures only. Real ones need accounts and permissions per person, which belong to the YUNTOX API:
 * without them anybody could sign in the name of the company.
 */
export function readSigningConfig(): DigidConfig | null {
  if (!IS_DEMO || !process.env.DIGID_TOKEN) return null;
  const config = readDigidConfig();
  return TEST_HOSTS.includes(new URL(config.baseUrl).hostname) ? config : null;
}
