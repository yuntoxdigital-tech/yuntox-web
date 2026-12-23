import 'server-only';
import { SIGNING_PARTIES, type SigningSession } from '@/shared/domain/signing';
import { DigidError } from '../digid/error';
import type { SigningDocument } from '../digid/models';

/** Tells which party each signatory is, and gives the browser only what it shows. */
export const toSigningSession = (
  reference: string,
  signatoryIds: readonly number[],
  { status, signatories }: SigningDocument,
): SigningSession => ({
  reference,
  status,
  signers: signatoryIds.map((id, index) => {
    const signatory = signatories.find((candidate) => candidate.id === id);
    const party = SIGNING_PARTIES[index];
    if (!signatory || !party) throw new DigidError('invalid-response', 'signatories');
    const { name, signUrl, hasSigned } = signatory;
    return { party, name, signUrl, hasSigned };
  }),
});
