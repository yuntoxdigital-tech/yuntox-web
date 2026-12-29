import 'server-only';
import { SIGNING_PARTIES, type SigningParty, type SigningSession } from '@/shared/domain/signing';
import { DigidError } from '../digid/error';
import type { SigningDocument } from '../digid/models';

/** Tells which party each signatory is, and gives the browser only what it shows: one signing link at most. */
export const toSigningSession = (
  reference: string,
  signatoryIds: readonly number[],
  { status, signatories }: SigningDocument,
  viewer?: SigningParty,
): SigningSession => ({
  reference,
  status,
  signers: signatoryIds.map((id, index) => {
    const signatory = signatories.find((candidate) => candidate.id === id);
    const party = SIGNING_PARTIES[index];
    if (!signatory || !party) throw new DigidError('invalid-response', 'signatories');
    const { name, signUrl, hasSigned } = signatory;
    return { party, name, hasSigned, ...(party === viewer ? { signUrl } : {}) };
  }),
});
