import 'server-only';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_WRITES = 60;

let windowStart = 0;
let writes = 0;

/**
 * Writes create documents and send emails in the name of the account.
 * ponytail: one counter per server process. Use a shared store and one counter per person with real accounts.
 */
export function isOverLimit(now = Date.now()): boolean {
  if (now - windowStart >= WINDOW_MS) {
    windowStart = now;
    writes = 0;
  }
  writes += 1;
  return writes > MAX_WRITES;
}
