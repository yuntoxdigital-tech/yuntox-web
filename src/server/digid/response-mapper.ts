import 'server-only';
import { businessInstant } from '@/shared/lib/dates';
import type { DocumentStatus, SigningDocument } from './models';
import type { DocumentResponse, FailureResponse } from './responses';
import { toPersonName } from './signatory-name';

const SIGNED = 3;

const STATUSES: Record<string, DocumentStatus> = {
  'En proceso de firma': 'pending',
  Completado: 'completed',
  Cancelado: 'cancelled',
  Eliminado: 'cancelled',
};

export const toSigningDocument = ({ document, signatories }: DocumentResponse): SigningDocument => ({
  id: document.id,
  // A status DIGID adds later must not look finished.
  status: STATUSES[document.status] ?? 'pending',
  signatories: signatories.map(({ id, name, url_sign, status, signature }) => {
    const hasSigned = status === SIGNED;
    // DIGID's dates are Mexico City time without saying so. Nothing else of the signature is passed on.
    const signedAt = hasSigned && signature?.fecha ? businessInstant(signature.fecha) : undefined;
    return {
      id,
      name: toPersonName(name),
      signUrl: url_sign,
      hasSigned,
      ...(signedAt ? { signedAt } : {}),
    };
  }),
});

export const toFailureMessage = ({ message, Message, error }: FailureResponse): string =>
  message ?? Message ?? error ?? '';
