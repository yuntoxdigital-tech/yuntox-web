'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { HIGH_MONTHLY_RATE_BPS, ratePeriodLabel } from '@/shared/domain/loan';
import { formatRate } from '@/shared/lib/rate';
import { TextField } from '@/shared/ui/text-field';
import { Notice } from '@/shared/ui/notice';
import { monthlyRateOf } from '../domain/loan-form-schema';
import type { LoanFormValues } from '../domain/loan-form-values';
import { useIsModified } from './modified-fields';
import { ReferenceButton } from './reference-button';
import type { LiveEstimate } from '../domain/live-estimate';

const RECOMMENDED = `Se recomienda un interés menor al ${HIGH_MONTHLY_RATE_BPS / 100}% mensual.`;

export function OrdinaryInterestFields({ estimate }: { estimate: LiveEstimate | null }) {
  const { register, formState } = useFormContext<LoanFormValues>();
  const { errors } = formState;
  const method = useWatch<LoanFormValues, 'method'>({ name: 'method' });
  const frequency = useWatch<LoanFormValues, 'frequency'>({ name: 'frequency' });
  const isFixedModified = useIsModified('fixedInterest');
  const isRateModified = useIsModified('rate');
  const customDays = useWatch<LoanFormValues, 'customDays'>({ name: 'customDays' });
  // The equivalence of a rate needs only the rate and its period, not the whole form.
  const monthlyRate = monthlyRateOf(useWatch<LoanFormValues>() as LoanFormValues);
  const shownMonthlyRate = method === 'fixed' ? estimate?.monthlyRateBps : (monthlyRate ?? undefined);

  return (
    <div className="space-y-4">
      {method === 'fixed' ? (
        <TextField
          label="Interés total en pesos"
          placeholder="Ej. 1500"
          prefix="$"
          suffix="MXN"
          inputMode="decimal"
          {...register('fixedInterest')}
          isModified={isFixedModified}
          error={errors.fixedInterest?.message}
          hint={`${
            estimate
              ? `≈ ${formatRate(estimate.monthlyRateBps)} mensual sobre el capital inicial (orientativo).`
              : 'La equivalencia aparece al completar los datos.'
          } ${RECOMMENDED}`}
        />
      ) : (
        <TextField
          label={`% de interés ${ratePeriodLabel(frequency, customDays)}`}
          placeholder="Ej. 2.5"
          suffix="%"
          inputMode="decimal"
          {...register('rate')}
          isModified={isRateModified}
          error={errors.rate?.message}
          hint={`${
            monthlyRate !== null
              ? `Equivale a ${formatRate(monthlyRate)} mensual (${formatRate(monthlyRate * 12)} anual).`
              : 'La equivalencia mensual aparece al completar los datos.'
          } ${RECOMMENDED}`}
        />
      )}
      {shownMonthlyRate !== undefined && Math.round(shownMonthlyRate) >= HIGH_MONTHLY_RATE_BPS ? (
        <Notice tone="warning">
          El interés alcanza o supera {HIGH_MONTHLY_RATE_BPS / 100}% mensual. Revisa las condiciones y las
          referencias; no es un límite legal.
        </Notice>
      ) : null}
      <ReferenceButton topic="market" />
    </div>
  );
}
