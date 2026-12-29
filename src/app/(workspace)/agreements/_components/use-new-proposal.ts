'use client';

import { useRouter } from 'next/navigation';
import { datesFromToday, toCreatorRole } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { clearLoanDraft } from '@/features/simulator/data/loan-draft';
import { useStartAgreement } from '@/features/simulator/components/use-start-agreement';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import { forgetNewAgreement } from './new-agreement-memory';

/** The two ways of starting again after a proposal was closed. */
export function useNewProposal({ role, quote }: Agreement) {
  const router = useRouter();
  const startAgreement = useStartAgreement();
  const creatorRole = toCreatorRole(role);
  return {
    onBlankProposal: () => {
      forgetNewAgreement();
      clearLoanDraft();
      router.push(ROUTES.newAgreement({ role: creatorRole }));
    },
    onReuseTerms: () => startAgreement(datesFromToday(quote.terms, businessDate()), creatorRole, 'previous'),
  };
}
