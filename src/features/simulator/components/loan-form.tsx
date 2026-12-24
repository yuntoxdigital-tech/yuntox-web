'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRef } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { IS_DEMO } from '@/shared/config/env';
import { LIMIT_LABELS, LOAN_ISSUE_MESSAGES, type LoanQuote, type LoanTerms } from '@/shared/domain/loan';
import { describeError } from '@/shared/http/app-error';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { TextField } from '@/shared/ui/text-field';
import { Notice } from '@/shared/ui/notice';
import { calculateLoan } from '../data/loan-calculator';
import { loanFormSchema } from '../domain/loan-form-schema';
import { calculatorTypeFor, type CalculatorType, type LoanFormValues } from '../domain/loan-form-values';
import { InterestFields } from './interest-fields';
import { ScheduleFields } from './schedule-fields';

const CALCULATORS: Record<CalculatorType, string> = {
  popular: 'Popular: interés en pesos',
  financial: 'Financiera: tasa mensual',
};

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
  const { register, control, handleSubmit, setError, setValue, formState } = form;
  const { errors, isSubmitting } = formState;

  const method = useWatch({ control, name: 'method' });
  // Counts edits, so an answer that arrives after a new edit is ignored.
  const edition = useRef(0);

  const discardQuote = () => {
    edition.current += 1;
    onQuote(null);
  };

  const calculate = async (terms: LoanTerms) => {
    const requested = edition.current;
    try {
      const quote = await calculateLoan(terms);
      if (requested === edition.current) onQuote(quote);
    } catch (error) {
      if (requested === edition.current)
        setError('root', { message: describeError(error, LOAN_ISSUE_MESSAGES) });
    }
  };

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => void handleSubmit(calculate)(event)} onChange={discardQuote}>
        {/* The demo calculates in the browser, at once. */}
        <LoadingOverlay isOpen={!IS_DEMO && isSubmitting} message="Calculando tu préstamo…" />
        <Card title="Configura tu préstamo">
          <div className="space-y-6">
            <ChoiceGroup
              legend="Elige tu calculadora"
              name="calculator"
              options={CALCULATORS}
              selected={calculatorTypeFor(method)}
              onChange={(event) => setValue('method', event.target.value === 'popular' ? 'fixed' : 'simple')}
            />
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
              hint={`Escribe un monto ${LIMIT_LABELS.principal}.`}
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
