/** Only https, or this machine where that is allowed. */
function parse(value: string, allowsLocal: boolean): URL | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  const isLocal = allowsLocal && url.protocol === 'http:' && url.hostname === 'localhost';
  return (url.protocol === 'https:' || isLocal) && !url.username && !url.password ? url : null;
}

/**
 * The one origin where files are sent and read, from the configuration, or null when it cannot be used. It is
 * never this site, whose proxy has a small limit. localhost is for development and for a site that runs there.
 */
export function storageOriginOf(
  configured: string | undefined,
  siteUrl: string,
  isDevelopment: boolean,
): string | null {
  const site = new URL(siteUrl);
  const url = parse(configured ?? '', isDevelopment || site.hostname === 'localhost');
  return url && url.origin !== site.origin ? url.origin : null;
}

/** A temporary address the API gives counts only inside that storage. */
export const isTemporaryUrl = (value: string, storageOrigin: string | null): boolean =>
  parse(value, true)?.origin === storageOrigin;

/** The card is only written on a page of Stripe. */
export const isProviderPage = (value: string): boolean => {
  const url = parse(value, false);
  return url !== null && (url.hostname === 'stripe.com' || url.hostname.endsWith('.stripe.com'));
};
