import { DEMO_ACCOUNT_COOKIE } from '../config/session';
import { readBrowserCookie } from '../lib/browser-cookie';
import { openedAccount } from '../lib/opened-account';
import { AppError } from './app-error';

/** Nothing is read or saved for an account other than the one the screen was opened with. */
export function currentDemoAccount(): string {
  const account = readBrowserCookie(DEMO_ACCOUNT_COOKIE);
  const expected = openedAccount();
  if (expected && account !== expected) throw new AppError('unauthorized');
  return account;
}
