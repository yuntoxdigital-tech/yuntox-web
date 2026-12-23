import 'server-only';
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
  signatories: signatories.map(({ id, name, url_sign, status }) => ({
    id,
    name: toPersonName(name),
    signUrl: url_sign,
    hasSigned: status === SIGNED,
  })),
});

export const toFailureMessage = ({ message, Message, error }: FailureResponse): string =>
  message ?? Message ?? error ?? '';
