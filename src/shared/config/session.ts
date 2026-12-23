import { IS_DEMO } from './env';

/** Fictional account number, written by the browser in demo mode only. */
export const DEMO_ACCOUNT_COOKIE = 'yuntox_demo_account';

/** Issued by the server in http mode. Never readable from JavaScript. */
export const ACCOUNT_COOKIE = 'yuntox_account';
export const ACCESS_COOKIE = 'yuntox_access';
export const REFRESH_COOKIE = 'yuntox_refresh';

/** Cookie holding the signed-in phone in the current mode. */
export const CURRENT_ACCOUNT_COOKIE = IS_DEMO ? DEMO_ACCOUNT_COOKIE : ACCOUNT_COOKIE;
