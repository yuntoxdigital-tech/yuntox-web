/** Reads a cookie that is visible to JavaScript. Session cookies of the real API are not. */
export function readBrowserCookie(name: string): string {
  const entry = document.cookie.split('; ').find((cookie) => cookie.startsWith(`${name}=`));
  return entry?.slice(name.length + 1) ?? '';
}
