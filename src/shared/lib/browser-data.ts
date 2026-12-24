const PREFIX = 'yuntox.';

/** Whoever uses this browser next must not find loans, profiles or signing references of the last person. */
export function clearBrowserData(): void {
  for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  sessionStorage.clear();
}
