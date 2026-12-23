/** Accepts only same-site paths, so a crafted link cannot send people elsewhere after signing in. */
export function toInternalPath(value: string | null | undefined, fallback: string): string {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  return value;
}
