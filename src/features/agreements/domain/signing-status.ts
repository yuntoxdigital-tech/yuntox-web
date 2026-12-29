import { z } from 'zod';
import { SIGNING_PARTIES, type SigningParty } from '@/shared/domain/signing';
import { orAbsent } from './or-absent';

const party = z.enum(SIGNING_PARTIES);

/** How the signing of the agreement, or of one of its documents, stands. */
const STATES = ['waitingData', 'pending', 'completed', 'rejected', 'expired', 'cancelled'] as const;
export type SigningState = (typeof STATES)[number];
const SIGNER_STATES = ['pending', 'validating', 'signed', 'identityFailed', 'rejected'] as const;
export type SignerState = (typeof SIGNER_STATES)[number];

const signerSchema = z.object({
  party,
  name: z.string(),
  state: z.enum(SIGNER_STATES),
  signedAt: orAbsent(z.iso.datetime({ offset: true })),
  /** Why the identity or the signature was refused, in words for the person. */
  reason: orAbsent(z.string()),
  signUrl: orAbsent(z.url({ protocol: /^https?$/ })),
});

export const signingStatusSchema = z.object({
  state: z.enum(STATES),
  /** Whose data is still missing before the documents can be made. */
  waitingOn: orAbsent(z.array(party)),
  /** Last day to sign. */
  dueOn: orAbsent(z.iso.date()),
  documents: z.array(
    z.object({
      id: z.enum(['loanContract', 'promissoryNote']),
      state: z.enum(STATES),
      reason: orAbsent(z.string()),
      signers: z.array(signerSchema),
    }),
  ),
});
export type SigningStatus = z.infer<typeof signingStatusSchema>;

const CAN_STILL_SIGN: readonly SignerState[] = ['pending', 'identityFailed'];

/** Nobody holds the signing link of another person, even if an answer brought it. */
export const ownLinkOnly = (status: SigningStatus, viewer: SigningParty): SigningStatus => ({
  ...status,
  documents: status.documents.map((document) => ({
    ...document,
    signers: document.signers.map((signer) => {
      const isMine =
        signer.party === viewer && document.state === 'pending' && CAN_STILL_SIGN.includes(signer.state);
      return { ...signer, signUrl: isMine ? signer.signUrl : undefined };
    }),
  })),
});
