'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { LOAN_ISSUE_MESSAGES, type LoanQuote, type LoanTerms } from '@/shared/domain/loan';
import { describeError } from '@/shared/http/app-error';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/field';
import { Notice } from '@/shared/ui/notice';
import { calculateLoan } from '../data/loan-calculator';
import { loanFormSchema, type LoanFormValues } from '../domain/loan-form';
import { InterestFields } from './interest-fields';
import { ScheduleFields } from './schedule-fields';

interface LoanFormProps {
  initialValues: LoanFormValues;
  /** Receives null as soon as an edit makes the last calculation obsolete. */
  onQuote: (quote: LoanQuote | null) => void;
}

export function LoanForm({ initialValues, onQuote }: LoanFormProps) {
  const form = useForm<LoanFormValues, unknown, LoanTerms>({
    resolver: zodResolver(loanFormSchema),
    defaultValues: initialValues,
  });
  const { register, handleSubmit, setError, formState } = form;
  const { errors, isSubmitting } = formState;

  const calculate = handleSubmit(async (terms) => {
    try {
      onQuote(await calculateLoan(terms));
    } catch (error) {
      setError('root', { message: describeError(error, LOAN_ISSUE_MESSAGES) });
    }
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={calculate} onChange={() => onQuote(null)}>
        <Card title="Configura tu préstamo">
          <div className="space-y-6">
            <TextField
              label="Nombre del acuerdo (opcional)"
              {...register('name')}
              error={errors.name?.message}
            />
            <TextField
              label="Monto del préstamo"
              prefix="$"
              suffix="MXN"
              inputMode="decimal"
              {...register('principal')}
              error={errors.principal?.message}
              hint="De $200 a $300,000."
            />
            <ScheduleFields />
            <InterestFields />
            {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
            <Button type="submit" fullWidth isLoading={isSubmitting}>
              Calcular
            </Button>
          </div>
        </Card>
      </form>
    </FormProvider>
  );
}
