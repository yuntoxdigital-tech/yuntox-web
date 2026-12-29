import { z } from 'zod';
import { protectionDraftSchema } from '@/features/agreements/domain/protection-draft';
import { agreementSchema } from '@/features/agreements/domain/types';
import { loanFormShape } from '@/features/simulator/domain/loan-form-schema';
import { loanQuoteSchema } from '@/shared/domain/loan';

/** The unsaved correction of a shared proposal, so a reload in this tab loses nothing. */
const schema = z.object({
  /** The version being corrected. If a newer one exists, the screen says so and saving fails. */
  original: agreementSchema,
  counterpartyName: z.string(),
  values: loanFormShape.nullable(),
  quote: loanQuoteSchema.nullable(),
  draft: protectionDraftSchema,
});
export type SharedEdit = z.infer<typeof schema>;

type Identity = { folio: string; createdAt: string };
const keyOf = ({ folio, createdAt }: Identity) => `yuntox.edit.${folio}.${createdAt}`;

export const sharedEditMemory = {
  read(agreement: Identity): SharedEdit | null {
    try {
      return schema.safeParse(JSON.parse(sessionStorage.getItem(keyOf(agreement)) ?? 'null')).data ?? null;
    } catch {
      return null;
    }
  },
  save(edit: SharedEdit): void {
    try {
      sessionStorage.setItem(keyOf(edit.original), JSON.stringify(edit));
    } catch {
      // Only a convenience: the screen works without it.
    }
  },
  forget: (agreement: Identity): void => sessionStorage.removeItem(keyOf(agreement)),
};
