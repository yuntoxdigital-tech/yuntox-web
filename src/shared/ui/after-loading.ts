/** The loading overlay that is open now. While it is, everything else on the page is inert. */
const openLoader = () => document.querySelector<HTMLDialogElement>('dialog[data-loader][open]');

export const isLoaderOpen = (): boolean => openLoader() !== null;

/** Runs at once, or as soon as the loading overlay closes. */
export function afterLoading(action: () => void): void {
  const loader = openLoader();
  if (loader) loader.addEventListener('close', action, { once: true });
  else action();
}

/**
 * Moves the focus where it is now expected. A frame later, once the loader or the dialog that was open is gone
 * and what replaces the pressed control is on the page.
 */
export function focusWhenFree(find: () => HTMLElement | null | undefined): void {
  afterLoading(() => requestAnimationFrame(() => find()?.focus()));
}
