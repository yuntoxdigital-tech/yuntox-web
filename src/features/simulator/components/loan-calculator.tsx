'use client';

import { useState, type ReactNode } from 'react';
import type { LoanQuote, LoanTerms } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { calculatorTypeOf, defaultFormValues, toFormValues, type CalculatorType } from '../domain/loan-form';
import { LoanForm } from './loan-form';
import { QuoteResult } from './quote-result';

const CALCULATORS: Record<CalculatorType, string> = {
  popular: 'Popular: interés en pesos',
  financial: 'Financiera: tasa mensual',
};

interface LoanCalculatorProps {
  today: IsoDate;
  initialType?: CalculatorType;
  initialTerms?: LoanTerms | null;
  /** What people can do with a valid calculation. */
  renderActions: (quote: LoanQuote) => ReactNode;
}

export function LoanCalculator({ today, initialType, initialTerms, renderActions }: LoanCalculatorProps) {
  const [type, setType] = useState<CalculatorType>(
    initialTerms ? calculatorTypeOf(initialTerms) : (initialType ?? 'popular'),
  );
  const [quote, setQuote] = useState<LoanQuote | null>(null);
  const canReuseTerms = initialTerms && calculatorTypeOf(initialTerms) === type;

  const changeType = (nextType: CalculatorType) => {
    setType(nextType);
    setQuote(null);
  };

  return (
    <div className="space-y-6">
      <ChoiceGroup
        legend="Elige tu calculadora"
        name="calculator"
        options={CALCULATORS}
        selected={type}
        onChange={(event) => changeType(event.target.value as CalculatorType)}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <LoanForm
          key={type}
          initialValues={canReuseTerms ? toFormValues(initialTerms) : defaultFormValues(type, today)}
          onQuote={setQuote}
        />
        <div aria-live="polite">
          <QuoteResult quote={quote}>{quote ? renderActions(quote) : null}</QuoteResult>
        </div>
      </div>
    </div>
  );
}
