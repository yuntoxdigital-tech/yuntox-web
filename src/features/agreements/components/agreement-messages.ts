import { PARTY_PHONE } from '../domain/documents';

export const AGREEMENT_MESSAGES: Record<string, string> = {
  'command-not-allowed': 'La acción ya no está disponible. Revisa el estado actual.',
  'party-phone': PARTY_PHONE,
  'identity-consent': 'Para subir archivos, primero autoriza el uso de tus datos de identidad.',
  'installment-registered': 'Esa cuota ya estaba registrada.',
  'stale-version': 'Las condiciones cambiaron. Revisa la versión actual.',
};
