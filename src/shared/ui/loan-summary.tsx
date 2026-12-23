import {
  describeFrequency,
  describeLateFee,
  describeOrdinaryRate,
  describePayments,
  METHOD_LABELS,
  type LoanQuote,
} from '@/shared/domain/loan';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { KeyValues } from './key-values';

export const LoanTotal = ({ quote }: { quote: LoanQuote }) => (
  <div className="rounded-card bg-navy p-5 text-white sm:p-6">
    <p className="text-sm font-semibold text-violet">Total a liquidar</p>
    <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
      {formatMoney(quote.totalCents)} <span className="text-base font-bold">MXN</span>
    </p>
    <p className="mt-3 text-sm leading-relaxed text-violet">
      Capital {formatMoney(quote.terms.principalCents)} + interés {formatMoney(quote.interestCents)}
    </p>
    <p className="mt-1 text-sm font-bold">
      {describePayments(quote.terms)} de {formatMoney(quote.regularPaymentCents)}
    </p>
  </div>
);

export function LoanConditions({ quote }: { quote: LoanQuote }) {
  const { terms, installments, regularPaymentCents } = quote;
  const last = installments.at(-1);
  const isLastAdjusted = last && last.paymentCents !== regularPaymentCents;
  return (
    <KeyValues
      items={[
        ['Método', METHOD_LABELS[terms.interest.method]],
        ['Frecuencia', describeFrequency(terms)],
        ['Inicio del préstamo', formatDate(terms.startDate)],
        ['Primer pago', formatDate(terms.firstPaymentDate)],
        ...(last ? [['Vencimiento', formatDate(last.date)] as const] : []),
        ...(isLastAdjusted ? [['Última cuota (ajuste)', formatMoney(last.paymentCents)] as const] : []),
        ['Interés ordinario', describeOrdinaryRate(quote)],
        ['Cargo por atraso', describeLateFee(terms.lateFee)],
      ]}
    />
  );
}
