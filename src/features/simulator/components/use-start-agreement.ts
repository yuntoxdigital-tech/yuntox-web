'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import type { LoanTerms } from '@/shared/domain/loan';
import { saveLoanDraft } from '../data/loan-draft';

/** Opens a new agreement that starts with these conditions. */
export function useStartAgreement() {
  const router = useRouter();
  return (
    terms: LoanTerms,
    role: 'lender' | 'borrower',
    source: 'simulation' | 'previous' = 'simulation',
  ) => {
    try {
      saveLoanDraft(terms);
    } catch (error) {
      notifyError(error);
      return;
    }
    router.push(ROUTES.newAgreement({ role, source }));
  };
}
