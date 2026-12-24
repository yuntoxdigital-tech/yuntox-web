import { describeError } from '@/shared/http/app-error';
import { notify } from '@/shared/ui/notify';
import { toneOf } from '@/shared/ui/notify-error';

const AUTH_MESSAGES: Record<string, string> = {
  'invalid-credentials': 'El número o la contraseña no coinciden.',
  'account-exists': 'Ese número ya tiene una cuenta. Inicia sesión.',
  'invalid-code': 'El código no es correcto. Revísalo e inténtalo de nuevo.',
  'code-expired': 'El código venció. Solicita uno nuevo.',
};

/** Shows the toast and returns the same message, which the form keeps next to the fields. */
export function reportAuthError(error: unknown): string {
  const message = describeError(error, AUTH_MESSAGES);
  notify(toneOf(error), message);
  return message;
}
