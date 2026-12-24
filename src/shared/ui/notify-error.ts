import { loginPath } from '@/shared/config/routes';
import { AppError, describeError, type AppErrorKind } from '@/shared/http/app-error';
import { notify, type ToastTone } from './notify';

/** Nothing is broken: the person can wait, check the current state or sign in again. */
const WARNINGS = new Set<AppErrorKind>(['timeout', 'tooManyRequests', 'conflict']);

export const toneOf = (error: unknown): ToastTone =>
  error instanceof AppError && WARNINGS.has(error.kind) ? 'warning' : 'error';

/** The one way to report that an operation failed. An expired session also offers the way back in. */
export function notifyError(error: unknown, messagesByCode?: Record<string, string>): void {
  const message = describeError(error, messagesByCode);
  if (!(error instanceof AppError && error.kind === 'unauthorized')) {
    notify(toneOf(error), message);
    return;
  }
  notify('warning', message, {
    duration: Infinity,
    action: {
      label: 'Iniciar sesión',
      onClick: () => window.location.assign(loginPath(window.location.pathname + window.location.search)),
    },
  });
}
