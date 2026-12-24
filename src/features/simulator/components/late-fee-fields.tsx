'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { formatRate } from '@/shared/lib/rate';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { TextField } from '@/shared/ui/text-field';
import type { LoanFormValues } from '../domain/loan-form-values';
import { ReferenceButton } from './reference-button';
import type { LiveEstimate } from '../domain/live-estimate';

const NOT_INCLUDED = 'No se incluye en las cuotas.';

export function LateFeeFields({ estimate }: { estimate: LiveEstimate | null }) {
  const { register, formState } = useFormContext<LoanFormValues>();
  const { errors } = formState;
  const kind = useWatch<LoanFormValues, 'lateFeeKind'>({ name: 'lateFeeKind' });
  const reference = estimate?.lateFeeBps;

  return (
    <div className="space-y-4">
      <ChoiceGroup
        legend="Cargo por atraso"
        options={{ daily: 'Pesos por día', monthlyRate: '% mensual' }}
        {...register('lateFeeKind')}
      />
      {kind === 'daily' ? (
        <TextField
          label="Por cada día de atraso"
          placeholder="Ej. 10"
          prefix="$"
          suffix="MXN"
          inputMode="decimal"
          {...register('dailyLateFee')}
          error={errors.dailyLateFee?.message}
          hint={
            reference ? `≈ ${formatRate(reference)} del préstamo en 30 días. ${NOT_INCLUDED}` : NOT_INCLUDED
          }
        />
      ) : (
        <TextField
          label="Tasa mensual por atraso"
          placeholder="Ej. 2"
          suffix="%"
          inputMode="decimal"
          {...register('lateFeeRate')}
          error={errors.lateFeeRate?.message}
          hint={`Sobre el saldo vencido. ${NOT_INCLUDED}`}
        />
      )}
      <ReferenceButton topic="legal" />
    </div>
  );
}
