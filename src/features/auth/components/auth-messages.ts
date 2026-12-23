import { describeError } from '@/shared/http/app-error';

const AUTH_MESSAGES: Record<string, string> = {
  'invalid-credentials': 'El número o la contraseña no coinciden.',
  'account-exists': 'Ese número ya tiene una cuenta. Inicia sesión.',
  'invalid-code': 'El código no es correcto. Revísalo e inténtalo de nuevo.',
  'code-expired': 'El código venció. Solicita uno nuevo.',
};

export const describeAuthError = (error: unknown): string => describeError(error, AUTH_MESSAGES);
