'use client';

import { useState, type ReactNode } from 'react';
import type { LoanQuote, LoanTerms } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { LoanTotal } from '@/shared/ui/loan-total';
import { defaultFormValues, toFormValues, type CalculatorType } from '../domain/loan-form-values';
import { LoanForm } from './loan-form';
import { QuoteResult } from './quote-result';

interface LoanCalculatorProps {
  today: IsoDate;
  initialType?: CalculatorType;
  initialTerms?: LoanTerms | null;
  /** What people can do with a valid calculation. */
  renderActions: (quote: LoanQuote) => ReactNode;
}

export function LoanCalculator({
  today,
  initialType = 'popular',
  initialTerms,
  renderActions,
}: LoanCalculatorProps) {
  const [quote, setQuote] = useState<LoanQuote | null>(null);
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <LoanForm
        initialValues={initialTerms ? toFormValues(initialTerms) : defaultFormValues(initialType, today)}
        onQuote={setQuote}
      />
      <div>
        {/* Always present, so screen readers announce the total and not the whole schedule. */}
        <div role="status" className={quote ? 'mb-6' : undefined}>
          {quote ? <LoanTotal quote={quote} /> : null}
        </div>
        <QuoteResult quote={quote}>{quote ? renderActions(quote) : null}</QuoteResult>
      </div>
    </div>
  );
}
