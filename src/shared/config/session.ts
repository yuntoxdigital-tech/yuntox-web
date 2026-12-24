import { IS_DEMO } from './env';

/** Fictional account number, written by the browser in demo mode only. */
export const DEMO_ACCOUNT_COOKIE = 'yuntox_demo_account';

/** The only demo account that starts with a complete profile. */
export const DEMO_PHONE = '5500000000';

/** Browsers accept this prefix only on secure cookies of this exact host, which plain-http development lacks. */
const HOST_PREFIX = process.env.NODE_ENV === 'production' ? '__Host-' : '';

/** Issued by the server in http mode. Never readable from JavaScript. */
export const ACCOUNT_COOKIE = `${HOST_PREFIX}yuntox_account`;
export const ACCESS_COOKIE = `${HOST_PREFIX}yuntox_access`;
export const REFRESH_COOKIE = `${HOST_PREFIX}yuntox_refresh`;

/** Cookie holding the signed-in phone in the current mode. */
export const CURRENT_ACCOUNT_COOKIE = IS_DEMO ? DEMO_ACCOUNT_COOKIE : ACCOUNT_COOKIE;
