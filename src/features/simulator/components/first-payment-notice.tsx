'use client';

import { useWatch } from 'react-hook-form';
import { daysBetween } from '@/shared/lib/dates';
import { Notice } from '@/shared/ui/notice';
import { firstPaymentTiming } from '../domain/first-payment-timing';
import type { LoanFormValues } from '../domain/loan-form-values';

const EFFECTS = {
  late: 'la espera no agrega interés',
  early: 'antes de un periodo completo: se cobra el interés de un periodo completo',
} as const;

/** Says what a first payment that is not one period after the start means for the interest. */
export function FirstPaymentNotice() {
  const values = useWatch<LoanFormValues>() as LoanFormValues;
  const timing = firstPaymentTiming(values);
  if (!timing) return null;

  return (
    <Notice>
      El primer pago es {daysBetween(values.startDate, values.firstPaymentDate)} días después del inicio del
      préstamo{timing === 'late' ? '; ' : ', '}
      {EFFECTS[timing]}.
    </Notice>
  );
}
