'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import {
  FREQUENCY_LABELS,
  isLoanDate,
  LOAN_LIMITS,
  suggestFirstPayment,
  type LoanTerms,
} from '@/shared/domain/loan';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { TextField } from '@/shared/ui/text-field';
import type { LoanFormValues } from '../domain/loan-form-values';

const { customDays: DAYS } = LOAN_LIMITS;

export function ScheduleFields() {
  const { register, getValues, setValue, formState } = useFormContext<LoanFormValues, unknown, LoanTerms>();
  const { errors } = formState;
  const frequency = useWatch<LoanFormValues, 'frequency'>({ name: 'frequency' });

  const method = useWatch<LoanFormValues, 'method'>({ name: 'method' });

  /** Moving the start or the frequency proposes the matching first payment. */
  const suggestDate = () => {
    const { startDate, frequency: chosen, customDays } = getValues();
    const days = Number(customDays);
    const hasValidDays = Number.isInteger(days) && days >= DAYS.min && days <= DAYS.max;
    if (!isLoanDate(startDate) || (chosen === 'custom' && !hasValidDays)) return;
    setValue('firstPaymentDate', suggestFirstPayment(startDate, chosen, days), {
      shouldValidate: formState.isSubmitted,
    });
  };

  return (
    <>
      <ChoiceGroup
        legend="Frecuencia de pagos"
        options={FREQUENCY_LABELS}
        {...register('frequency', { onChange: suggestDate })}
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {frequency === 'custom' ? (
          <TextField
            label="¿Cada cuántos días?"
            placeholder="Ej. 10"
            suffix="días"
            inputMode="numeric"
            {...register('customDays', { onChange: suggestDate })}
            error={errors.customDays?.message}
          />
        ) : null}
        {frequency === 'single' ? null : (
          <div className={frequency === 'custom' ? undefined : 'sm:col-span-2'}>
            <TextField
              label="¿Cuántos pagos?"
              placeholder="Ej. 12"
              suffix="pagos"
              inputMode="numeric"
              {...register('installmentCount')}
              error={errors.installmentCount?.message}
            />
          </div>
        )}
        <TextField
          label="Inicio del préstamo"
          type="date"
          {...register('startDate', { onChange: suggestDate })}
          error={errors.startDate?.message}
        />
        <TextField
          label={frequency === 'single' ? 'Fecha del pago único' : 'Fecha del primer pago'}
          type="date"
          {...register('firstPaymentDate')}
          error={errors.firstPaymentDate?.message}
          {...(method !== 'fixed' && frequency !== 'single'
            ? {
                hint: 'Si no es justo un periodo después del inicio, la primera cuota cobra los días reales.',
              }
            : {})}
        />
      </div>
    </>
  );
}
