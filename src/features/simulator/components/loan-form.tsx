'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import {
  calculateQuote,
  LIMIT_LABELS,
  LOAN_ISSUE_MESSAGES,
  type LoanQuote,
  type LoanTerms,
} from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import type { IsoDate } from '@/shared/lib/dates';
import { Notice } from '@/shared/ui/notice';
import type { Perspective } from '../domain/calculator-examples';
import { loanFormSchema } from '../domain/loan-form-schema';
import { changedFields } from '../domain/changed-fields';
import { calculatorTypeFor, type LoanFormValues } from '../domain/loan-form-values';
import { ModifiedMark } from '@/shared/ui/modified-mark';
import { focusFirstError } from '@/shared/lib/focus-first-error';
import { ModifiedFields } from './modified-fields';
import { CalculatorCards } from './calculator-cards';
import { PrincipalSlider } from './principal-slider';
import { InterestFields } from './interest-fields';
import { InterestMethodFields } from './interest-method-fields';
import { ScheduleFields } from './schedule-fields';

/** Where a form survives leaving the page. */
export interface FormMemory {
  read: () => LoanFormValues | null;
  save: (values: LoanFormValues) => void;
}

/** What a screen adds to the calculator: more fields, and the version being corrected. */
export interface LoanFormExtras {
  leading?: ReactNode;
  /** Runs on every attempt to calculate, even if a field is wrong. */
  onAttempt?: () => void;
  original?: LoanFormValues | undefined;
  nameHint?: string;
  calculateLabel?: string;
  /** Earlier first payments are refused: an agreement cannot be shared with them. */
  minFirstPayment?: IsoDate;
}

interface LoanFormProps extends LoanFormExtras {
  initialValues: LoanFormValues;
  /** Receives null as soon as an edit makes the last calculation obsolete. */
  onQuote: (quote: LoanQuote | null) => void;
  memory?: FormMemory | undefined;
  perspective: Perspective;
}

export function LoanForm({
  initialValues,
  onQuote,
  memory,
  perspective,
  leading,
  onAttempt,
  original,
  nameHint,
  calculateLabel = 'Calcular',
  minFirstPayment,
}: LoanFormProps) {
  const form = useForm<LoanFormValues, unknown, LoanTerms>({
    resolver: zodResolver(loanFormSchema),
    defaultValues: initialValues,
    // Focused below, which also reaches the fields a screen adds before the calculator's.
    shouldFocusError: false,
  });
  const { register, control, handleSubmit, setError, setValue, formState, reset, subscribe } = form;
  const { errors } = formState;

  const method = useWatch({ control, name: 'method' });

  const values = useWatch({ control }) as LoanFormValues;
  const modified = original ? changedFields(original, values) : new Set<never>();

  // After hydration, because the server does not know what this tab remembers.
  useEffect(() => {
    if (!memory) return;
    const remembered = memory.read();
    if (remembered) reset(remembered, { keepDefaultValues: true });
    return subscribe({ formState: { values: true }, callback: ({ values }) => memory.save(values) });
  }, [memory, reset, subscribe]);

  const calculate = (terms: LoanTerms) => {
    if (minFirstPayment && terms.firstPaymentDate < minFirstPayment) {
      setError(
        'firstPaymentDate',
        { message: 'La fecha del primer pago ya pasó. Elige hoy o una posterior.' },
        { shouldFocus: true },
      );
      return;
    }
    const quote = calculateQuote(terms);
    if (quote.ok) onQuote(quote.value);
    else setError('root', { message: LOAN_ISSUE_MESSAGES[quote.error] });
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          onAttempt?.();
          const element = event.currentTarget;
          // The first error as it is seen, which may be a field the screen added before the calculator's.
          void handleSubmit(calculate, () => focusFirstError(element))(event);
        }}
        onChange={() => onQuote(null)}
      >
        <ModifiedFields value={modified}>
          <Card title={perspective === 'borrower' ? 'Configura tu solicitud' : 'Configura tu préstamo'}>
            <div className="space-y-6">
              {modified.has('method') ? <ModifiedMark /> : null}
              <CalculatorCards
                selected={calculatorTypeFor(method)}
                perspective={perspective}
                onSelect={(type) => setValue('method', type === 'popular' ? 'fixed' : 'simple')}
              />
              {method === 'fixed' ? null : <InterestMethodFields />}
              <TextField
                label="Nombre del acuerdo (opcional)"
                placeholder="Ej. Arreglo de la cocina"
                {...register('name')}
                error={errors.name?.message}
                hint={nameHint}
                isModified={modified.has('name')}
              />
              {leading}
              <div>
                <TextField
                  label="Monto del préstamo"
                  placeholder="Ej. 10000"
                  prefix="$"
                  suffix="MXN"
                  inputMode="decimal"
                  {...register('principal')}
                  isModified={modified.has('principal')}
                  error={errors.principal?.message}
                  hint={`Escribe un monto ${LIMIT_LABELS.principal}.`}
                />
                <PrincipalSlider />
              </div>
              <ScheduleFields />
              <InterestFields />
              {errors.root ? <Notice tone="error">{errors.root.message}</Notice> : null}
              <Button type="submit" variant="accent" icon={Calculator} fullWidth>
                {calculateLabel}
              </Button>
            </div>
          </Card>
        </ModifiedFields>
      </form>
    </FormProvider>
  );
}
