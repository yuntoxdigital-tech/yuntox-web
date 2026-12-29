import { z } from 'zod';
import { AGREEMENT_ROLES } from '@/features/agreements/domain/types';
import { loanFormShape } from '@/features/simulator/domain/loan-form-schema';

/** The unsaved first step, so leaving it in this tab loses nothing. */
const KEY = 'yuntox.new-agreement.v1';
const schema = z.object({
  /** The simulation it started from: another one replaces what is remembered. */
  base: z.string(),
  role: z.enum(AGREEMENT_ROLES).exclude(['guarantor']),
  counterpartyName: z.string(),
  values: loanFormShape.nullable(),
});
export type NewAgreementDraft = z.infer<typeof schema>;

export function readNewAgreement(): NewAgreementDraft | null {
  try {
    return schema.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

export function saveNewAgreement(draft: NewAgreementDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Only a convenience: the form works without it.
  }
}

export const forgetNewAgreement = (): void => sessionStorage.removeItem(KEY);
