import { z } from 'zod';
import { parseMoney, toAmountInput } from '@/shared/lib/money';
import {
  guarantorContactSchema,
  pledgeSchema,
  SAFEGUARD_IDS,
  withRequired,
  type SafeguardId,
} from './safeguards';
import type { Agreement, AgreementProtection } from './types';

/** What the person has chosen and written in step 2, complete or not. */
export const protectionDraftSchema = z.object({
  chosen: z.array(z.enum(SAFEGUARD_IDS)),
  contact: z.object({ name: z.string(), whatsapp: z.string(), email: z.string() }),
  pledge: z.object({ description: z.string(), value: z.string() }),
});
export type ProtectionDraft = z.infer<typeof protectionDraftSchema>;

export const toProtectionDraft = ({
  safeguards,
  guarantorContact,
  pledge,
}: AgreementProtection): ProtectionDraft => ({
  chosen: [...safeguards],
  contact: guarantorContact ?? { name: '', whatsapp: '', email: '' },
  pledge: pledge
    ? { description: pledge.description, value: toAmountInput(pledge.valueCents) }
    : { description: '', value: '' },
});

type FieldErrors = Partial<Record<string, string[]>>;
export const NO_ERRORS: { contact: FieldErrors; pledge: FieldErrors } = { contact: {}, pledge: {} };

/** An amount too big to be read is told apart from a missing one. */
const centsOf = (value: string): number => {
  const isTooBig = Number(value.replaceAll(',', '')) >= 1e9;
  return parseMoney(value) ?? (isTooBig ? Number.MAX_SAFE_INTEGER : 0);
};

const parsePledge = ({ description, value }: ProtectionDraft['pledge']) =>
  pledgeSchema.safeParse({ description, valueCents: centsOf(value) });

const errorsOf = <Data>(result: z.ZodSafeParseResult<Data> | null): FieldErrors =>
  result?.error ? z.flattenError(result.error).fieldErrors : {};

/** Only who asks for the loan describes the guarantor and the pledge. */
export function checkProtection(role: Agreement['role'], draft: ProtectionDraft) {
  const safeguards = withRequired(draft.chosen);
  const isDescribed = (id: SafeguardId) => role === 'borrower' && safeguards.includes(id);
  const contact = isDescribed('guarantor') ? guarantorContactSchema.safeParse(draft.contact) : null;
  const pledge = isDescribed('pledge') ? parsePledge(draft.pledge) : null;
  const errors = { contact: errorsOf(contact), pledge: errorsOf(pledge) };
  if (contact?.error || pledge?.error) return { errors, protection: null };
  const protection: AgreementProtection = {
    safeguards,
    ...(contact ? { guarantorContact: contact.data } : {}),
    ...(pledge ? { pledge: pledge.data } : {}),
  };
  return { errors, protection };
}
