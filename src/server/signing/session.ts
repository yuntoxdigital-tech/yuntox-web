import 'server-only';
import { SIGNING_PARTIES, type SigningSession } from '@/shared/domain/signing';
import { DigidError } from '../digid/error';
import type { DigidDocument } from '../digid/schemas';
import { toPersonName } from '../digid/signatory-name';

const STATUSES: Record<string, SigningSession['status']> = {
  Completado: 'completed',
  Cancelado: 'cancelled',
  Eliminado: 'cancelled',
};

/** Translates DIGID's document into the terms of YUNTOX. */
export const toSigningSession = (
  reference: string,
  signatoryIds: readonly number[],
  document: DigidDocument,
): SigningSession => ({
  reference,
  status: STATUSES[document.status] ?? 'pending',
  signers: signatoryIds.map((id, index) => {
    const signatory = document.signatories.find((candidate) => candidate.id === id);
    const party = SIGNING_PARTIES[index];
    if (!signatory || !party) throw new DigidError('invalid-response', 'signatories');
    return {
      party,
      name: toPersonName(signatory.name),
      signUrl: signatory.signUrl,
      hasSigned: signatory.hasSigned,
    };
  }),
});
