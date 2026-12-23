'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { HIGH_MONTHLY_RATE_BPS } from '@/shared/domain/loan';
import { formatRate } from '@/shared/lib/rate';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { TextField } from '@/shared/ui/field';
import { Notice } from '@/shared/ui/notice';
import type { LoanFormValues } from '../domain/loan-form';
import { ReferenceButton } from './reference-button';
import type { LiveEstimate } from './use-live-estimate';

export function OrdinaryInterestFields({ estimate }: { estimate: LiveEstimate | null }) {
  const { register, formState } = useFormContext<LoanFormValues>();
  const { errors } = formState;
  const method = useWatch<LoanFormValues, 'method'>({ name: 'method' });

  return (
    <div className="space-y-4">
      {method === 'fixed' ? (
        <TextField
          label="Interés total en pesos"
          prefix="$"
          suffix="MXN"
          inputMode="decimal"
          {...register('fixedInterest')}
          error={errors.fixedInterest?.message}
          hint={
            estimate
              ? `≈ ${formatRate(estimate.monthlyRateBps)} mensual sobre el capital inicial (orientativo).`
              : 'La equivalencia aparece al completar los datos.'
          }
        />
      ) : (
        <>
          <ChoiceGroup
            legend="Tipo de interés"
            options={{ simple: 'Simple', compound: 'Compuesto' }}
            {...register('method')}
          />
          <TextField
            label="Tasa mensual"
            suffix="%"
            inputMode="decimal"
            {...register('monthlyRate')}
            error={errors.monthlyRate?.message}
            hint={estimate ? `${formatRate(estimate.monthlyRateBps * 12)} anual nominal.` : undefined}
          />
        </>
      )}
      {estimate && estimate.monthlyRateBps >= HIGH_MONTHLY_RATE_BPS ? (
        <Notice tone="warning">
          El interés alcanza o supera 3% mensual. Revisa las condiciones y las referencias; no es un límite
          legal.
        </Notice>
      ) : null}
      <ReferenceButton topic="market" />
    </div>
  );
}
