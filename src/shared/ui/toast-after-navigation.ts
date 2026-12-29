import type { ToastTone } from './notify';

const KEY = 'yuntox.toast';

/** For operations that end by loading another page, where a toast shown now would be lost. */
export function toastAfterNavigation(message: string, tone: ToastTone = 'success'): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify([message, tone]));
  } catch {
    // The operation worked. Without storage only its message is missing.
  }
}

export function takePendingToast(): [message: string, tone: ToastTone] | null {
  try {
    const saved = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}
