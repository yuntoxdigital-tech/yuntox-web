import type { Agreement } from '../domain/types';

export const protectionTitle = (role: Agreement['role']): string =>
  role === 'borrower' ? '¿Qué nivel de seguridad ofreces?' : '¿Qué nivel de seguridad necesitas?';
