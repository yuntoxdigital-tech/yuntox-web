import { AppError } from '@/shared/http/app-error';
import { currentDemoAccount } from '@/shared/http/demo-account';

/**
 * By folio, which is never reused: the other accounts of the demo read the same document, and each screen shows
 * only its own link. The account is still checked, so a screen of another one reads and writes nothing.
 */
const keyOf = (folio: string): string => {
  currentDemoAccount();
  return `yuntox.signing.v4.${folio}`;
};

function guard<Value>(operation: () => Value): Value {
  try {
    return operation();
  } catch {
    throw new AppError('storage');
  }
}

/** Remembers in this browser which document belongs to each agreement. The YUNTOX API will do it later. */
export const referenceStore = {
  read: (folio: string): string | null => {
    const key = keyOf(folio);
    return guard(() => localStorage.getItem(key));
  },
  save: (folio: string, reference: string): void => {
    const key = keyOf(folio);
    guard(() => localStorage.setItem(key, reference));
  },
  remove: (folio: string): void => {
    const key = keyOf(folio);
    guard(() => localStorage.removeItem(key));
  },
};
