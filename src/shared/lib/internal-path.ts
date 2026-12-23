const PLACEHOLDER_ORIGIN = 'http://internal.invalid';

/**
 * Accepts only same-site paths, so a crafted link cannot send people elsewhere after signing in. The value is
 * resolved the way a browser does it, because browsers ignore tabs and line breaks and read "\" as "/".
 */
export function toInternalPath(value: string | null | undefined, fallback: string): string {
  if (!value?.startsWith('/') || !URL.canParse(value, PLACEHOLDER_ORIGIN)) return fallback;
  const { origin, pathname, search, hash } = new URL(value, PLACEHOLDER_ORIGIN);
  return origin === PLACEHOLDER_ORIGIN && !pathname.startsWith('//') ? pathname + search + hash : fallback;
}
