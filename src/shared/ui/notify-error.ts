import { toast } from 'sonner';
import { loginPath } from '@/shared/config/routes';
import { AppError, describeError } from '@/shared/http/app-error';

/** The one way to report that an operation failed. An expired session also offers the way back in. */
export function notifyError(error: unknown, messagesByCode?: Record<string, string>): void {
  const isSignedOut = error instanceof AppError && error.kind === 'unauthorized';
  toast.error(describeError(error, messagesByCode), {
    ...(isSignedOut
      ? {
          duration: Infinity,
          action: {
            label: 'Iniciar sesión',
            onClick: () =>
              window.location.assign(loginPath(window.location.pathname + window.location.search)),
          },
        }
      : {}),
  });
}
