import { DEMO_ACCOUNT_COOKIE } from '@/shared/config/session';
import { AppError } from '@/shared/http/app-error';
import { readBrowserCookie } from '@/shared/lib/browser-cookie';

const keyOf = (folio: string): string =>
  `yuntox.signing.v2.${readBrowserCookie(DEMO_ACCOUNT_COOKIE)}.${folio}`;

function guard<Value>(operation: () => Value): Value {
  try {
    return operation();
  } catch {
    throw new AppError('storage');
  }
}

/** Remembers in this browser which document belongs to each agreement. The YUNTOX API will do it later. */
export const referenceStore = {
  read: (folio: string): string | null => guard(() => localStorage.getItem(keyOf(folio))),
  save: (folio: string, reference: string): void =>
    guard(() => localStorage.setItem(keyOf(folio), reference)),
  remove: (folio: string): void => guard(() => localStorage.removeItem(keyOf(folio))),
};
