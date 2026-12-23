import { z } from 'zod';
import { signersSchema, type SigningParty } from '@/shared/domain/signing';

export const signersFormSchema = z.object({ signers: signersSchema });
export type SignersForm = z.infer<typeof signersFormSchema>;

/** Somebody who has to sign, as the agreement knows them. */
export interface ExpectedSigner {
  party: SigningParty;
  label: string;
  name: string;
}
