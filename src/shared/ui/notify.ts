import { toast, type ExternalToast } from 'sonner';
import { afterLoading } from './after-loading';

export type ToastTone = 'success' | 'warning' | 'error';

const TOASTS: Record<ToastTone, { title: string; duration: number }> = {
  success: { title: 'Listo', duration: 5_000 },
  warning: { title: 'Atención', duration: 8_000 },
  error: { title: 'No se pudo completar', duration: 10_000 },
};

/** A modal dialog hides what is outside it: a toast could not be read aloud or closed. */
const closeDialogs = () =>
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((dialog) => dialog.close());

/** The one way to show a toast: the tone sets its title and how long it stays, the message says what happened. */
export function notify(tone: ToastTone, message: string, options?: ExternalToast): void {
  const { title, duration } = TOASTS[tone];
  afterLoading(() => {
    closeDialogs();
    toast[tone](title, { description: message, duration, ...options });
  });
}
