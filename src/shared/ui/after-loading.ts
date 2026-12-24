/** The loading overlay that is open now. While it is, everything else on the page is inert. */
const openLoader = () => document.querySelector<HTMLDialogElement>('dialog[data-loader][open]');

export const isLoaderOpen = (): boolean => openLoader() !== null;

/** Runs at once, or as soon as the loading overlay closes. */
export function afterLoading(action: () => void): void {
  const loader = openLoader();
  if (loader) loader.addEventListener('close', action, { once: true });
  else action();
}
