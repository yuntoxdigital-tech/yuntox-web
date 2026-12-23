import { describeError } from '@/shared/http/app-error';

const AGREEMENT_MESSAGES: Record<string, string> = {
  'command-not-allowed': 'La acción ya no está disponible. Revisa el estado actual.',
  'stale-version': 'Las condiciones cambiaron. Revisa la versión actual.',
};

export const describeAgreementError = (error: unknown): string => describeError(error, AGREEMENT_MESSAGES);
