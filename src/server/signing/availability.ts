import 'server-only';
import { IS_DEMO, SITE_URL } from '@/shared/config/env';
import { readDigidConfig, type DigidConfig } from '../digid/config';

/** Localhost is the fake DIGID of the end-to-end tests. */
const TEST_HOSTS = ['pruebas.digidmexico.com.mx', 'localhost'];
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const isLocal = (url: string): boolean => LOCAL_HOSTS.includes(URL.parse(url)?.hostname ?? '');

/**
 * Test signatures only, and only on the developer's computer. The demo has no real accounts, so on a public
 * address anybody could create documents and send emails in the name of the company. Real signatures need
 * accounts and permissions per person, which belong to the YUNTOX API.
 *
 * @param host The Host header of the request.
 */
export function readSigningConfig(host: string | null): DigidConfig | null {
  const { DIGID_BASE_URL, DIGID_CLIENT_ID, DIGID_TOKEN } = process.env;
  if (!IS_DEMO || !isLocal(SITE_URL) || !isLocal(`http://${host ?? ''}`)) return null;
  if (!DIGID_BASE_URL || !DIGID_CLIENT_ID || !DIGID_TOKEN) return null;
  const config = readDigidConfig();
  return TEST_HOSTS.includes(new URL(config.baseUrl).hostname) ? config : null;
}
