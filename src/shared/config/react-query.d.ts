import '@tanstack/react-query';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** What the person reads while the operation runs. */
      loadingMessage?: string;
      /** Shown as a toast when it works, even if the screen changed meanwhile. */
      successMessage?: string;
    };
  }
}
