/** Once the errors are on screen, goes to the first one as it is seen. */
export const focusFirstError = (root: HTMLElement | null): void => {
  requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
};
