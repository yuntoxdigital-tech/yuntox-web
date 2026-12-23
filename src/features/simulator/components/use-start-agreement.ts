'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ROUTES } from '@/shared/config/routes';
import type { LoanTerms } from '@/shared/domain/loan';
import { describeError } from '@/shared/http/app-error';
import { saveLoanDraft } from '../data/loan-draft';

/** Opens a new agreement that starts with these conditions. */
export function useStartAgreement() {
  const router = useRouter();
  return (terms: LoanTerms, role: 'lender' | 'borrower') => {
    try {
      saveLoanDraft(terms);
    } catch (error) {
      toast.error(describeError(error));
      return;
    }
    router.push(ROUTES.newAgreement({ role, source: 'simulation' }));
  };
}
