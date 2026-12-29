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
import { FirstPaymentNotice } from './first-payment-notice';
import { useIsModified } from './modified-fields';

const { customDays: DAYS } = LOAN_LIMITS;

export function ScheduleFields() {
  const { register, getValues, setValue, formState } = useFormContext<LoanFormValues, unknown, LoanTerms>();
  const { errors } = formState;
  const frequency = useWatch<LoanFormValues, 'frequency'>({ name: 'frequency' });
  const isModified = {
    frequency: useIsModified('frequency'),
    customDays: useIsModified('customDays'),
    installmentCount: useIsModified('installmentCount'),
    startDate: useIsModified('startDate'),
    firstPaymentDate: useIsModified('firstPaymentDate'),
  };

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
        isModified={isModified.frequency}
        {...register('frequency', { onChange: suggestDate })}
      />
      {/* Two columns as soon as they fit, also on a phone; the first payment takes a whole row. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] items-end gap-x-3 gap-y-5">
        {frequency === 'custom' ? (
          <TextField
            label="¿Cada cuántos días?"
            placeholder="Ej. 10"
            suffix="días"
            inputMode="numeric"
            {...register('customDays', { onChange: suggestDate })}
            isModified={isModified.customDays}
            error={errors.customDays?.message}
          />
        ) : null}
        {frequency === 'single' ? null : (
          <TextField
            label="¿Cuántos pagos?"
            placeholder="Ej. 12"
            suffix="pagos"
            inputMode="numeric"
            {...register('installmentCount')}
            isModified={isModified.installmentCount}
            error={errors.installmentCount?.message}
          />
        )}
        <TextField
          label="Inicio del préstamo"
          type="date"
          {...register('startDate', { onChange: suggestDate })}
          isModified={isModified.startDate}
          error={errors.startDate?.message}
        />
        <div className="col-span-full">
          <TextField
            label={frequency === 'single' ? 'Fecha del pago único' : 'Fecha del primer pago'}
            type="date"
            {...register('firstPaymentDate')}
            isModified={isModified.firstPaymentDate}
            error={errors.firstPaymentDate?.message}
          />
        </div>
      </div>
      <FirstPaymentNotice />
    </>
  );
}
