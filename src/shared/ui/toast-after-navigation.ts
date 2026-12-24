const KEY = 'yuntox.toast';

/** For operations that end by loading another page, where a toast shown now would be lost. */
export function toastAfterNavigation(message: string): void {
  try {
    sessionStorage.setItem(KEY, message);
  } catch {
    // The operation worked. Without storage only its message is missing.
  }
}

export function takePendingToast(): string | null {
  try {
    const message = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return message;
  } catch {
    return null;
  }
}
