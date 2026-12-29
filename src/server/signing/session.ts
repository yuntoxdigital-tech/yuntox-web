import 'server-only';
import {
  SIGNING_PARTIES,
  type SignableDocument,
  type SigningParty,
  type SigningSession,
} from '@/shared/domain/signing';
import { DigidError } from '../digid/error';
import type { SigningDocument } from '../digid/models';

export type TypedDocument = SigningDocument & { type: SignableDocument };

function statusOf(documents: readonly TypedDocument[]): SigningSession['status'] {
  if (documents.some(({ status }) => status === 'cancelled')) return 'cancelled';
  return documents.every(({ status }) => status === 'completed') ? 'completed' : 'pending';
}

/** Tells which party each signatory is, and gives the browser only what it shows: its own signing links. */
export const toSigningSession = (
  reference: string,
  signatoryIds: readonly number[],
  documents: readonly TypedDocument[],
  viewer?: SigningParty,
): SigningSession => ({
  reference,
  status: statusOf(documents),
  documents: documents.map(({ type, status, signatories }) => ({
    type,
    status,
    signers: signatoryIds.map((id, index) => {
      const signatory = signatories.find((candidate) => candidate.id === id);
      const party = SIGNING_PARTIES[index];
      if (!signatory || !party) throw new DigidError('invalid-response', 'signatories');
      const { name, signUrl, hasSigned, signedAt } = signatory;
      return {
        party,
        name,
        hasSigned,
        ...(signedAt ? { signedAt } : {}),
        ...(party === viewer ? { signUrl } : {}),
      };
    }),
  })),
});
