import { describeConditions, describePayments, type LoanQuote } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { KeyValues } from './key-values';

export const LoanTotal = ({ quote }: { quote: LoanQuote }) => (
  <div className="rounded-card bg-navy p-[min(1.25rem,5.6vw)] text-white sm:p-6">
    <p className="text-sm font-semibold text-violet">Total a liquidar</p>
    <p className="mt-1 text-[min(1.875rem,8.4vw)] font-extrabold tracking-tight sm:text-4xl">
      {formatMoney(quote.totalCents)} <span className="text-base font-semibold">MXN</span>
    </p>
    <p className="mt-3 text-sm leading-relaxed text-violet">
      Capital {formatMoney(quote.terms.principalCents)} + interés {formatMoney(quote.interestCents)}
    </p>
    <p className="mt-1 text-sm font-semibold">
      {describePayments(quote.terms)} de {formatMoney(quote.regularPaymentCents)}
    </p>
  </div>
);

export const LoanConditions = ({ quote }: { quote: LoanQuote }) => (
  <KeyValues items={describeConditions(quote)} />
);
