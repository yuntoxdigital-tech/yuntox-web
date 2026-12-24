import { formatDate } from '@/shared/lib/dates';
import { formatMoney, formatShortMoney } from '@/shared/lib/money';
import { formatRate } from '@/shared/lib/rate';
import { effectiveCount } from './calendar';
import { LOAN_LIMITS, type Range } from './limits';
import type { InterestMethod, LateFee, LoanIssue, LoanQuote, LoanTerms, PaymentFrequency } from './types';

export const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  weekly: 'Semanal',
  every15Days: 'Quincenal',
  monthly: 'Mensual',
  single: 'Un pago',
  custom: 'Personalizado',
};

const METHOD_LABELS: Record<InterestMethod, string> = {
  fixed: 'Interés fijo en pesos',
  simple: 'Interés simple',
  compound: 'Interés compuesto',
};

const range = ({ min, max }: Range, format: (value: number) => string | number = (value) => value): string =>
  `de ${format(min)} a ${format(max)}`;

/** Every text that mentions a limit is built from its value. */
export const LIMIT_LABELS = {
  principal: range(LOAN_LIMITS.principalCents, formatShortMoney),
  fixedInterest: range(LOAN_LIMITS.fixedInterestCents, formatShortMoney),
  dailyLateFee: range(LOAN_LIMITS.dailyLateFeeCents, formatShortMoney),
  monthlyRate: range(LOAN_LIMITS.monthlyRateBps, (bps) => bps / 100),
  customDays: range(LOAN_LIMITS.customDays),
  installmentCount: range(LOAN_LIMITS.installmentCount),
} as const;

export const LOAN_ISSUE_MESSAGES: Record<LoanIssue, string> = {
  principalOutOfRange: `Elige un monto ${LIMIT_LABELS.principal} MXN.`,
  interestOutOfRange: 'Revisa el interés: está fuera del rango permitido.',
  lateFeeOutOfRange: 'Revisa el cargo por atraso: está fuera del rango permitido.',
  customDaysOutOfRange: `Elige una frecuencia ${LIMIT_LABELS.customDays} días.`,
  installmentCountOutOfRange: `Elige ${LIMIT_LABELS.installmentCount} pagos.`,
  datesOutOfRange: 'Elige fechas entre los años 2000 y 2099.',
  endOutOfRange: 'El último pago quedaría después de 2099. Reduce el número de pagos o su intervalo.',
  firstPaymentNotAfterStart: 'El primer pago debe ser posterior al inicio del préstamo.',
  paymentTooSmall: 'Cada pago debe ser de al menos $1. Reduce la cantidad de pagos.',
  loanNeverAmortizes: 'Con tantos pagos la cuota no alcanza a cubrir el capital. Reduce los pagos o la tasa.',
};

export const displayName = ({ name }: LoanTerms): string => name.trim() || 'Simulación de préstamo';

export const describeFrequency = ({ frequency, customDays }: LoanTerms): string =>
  frequency === 'custom' ? `Cada ${customDays} días` : FREQUENCY_LABELS[frequency];

export const describePayments = (terms: LoanTerms): string => {
  const count = effectiveCount(terms);
  return count === 1 ? '1 pago' : `${count} pagos`;
};

const describeOrdinaryRate = ({ terms, monthlyRateBps }: LoanQuote): string =>
  `${formatRate(monthlyRateBps)} mensual${terms.interest.method === 'fixed' ? ' aprox.' : ''}`;

const describeLateFee = (lateFee: LateFee): string =>
  lateFee.kind === 'daily'
    ? `${formatMoney(lateFee.amountCents)} por día`
    : `${formatRate(lateFee.rateBps)} mensual sobre saldo vencido`;

/** For example "12 pagos de $1,033.33 (el primero, de $2,033.33)". */
export function describeSchedule({ terms, installments, regularPaymentCents }: LoanQuote): string {
  const summary = `${describePayments(terms)} de ${formatMoney(regularPaymentCents)}`;
  const first = installments[0]?.paymentCents ?? regularPaymentCents;
  return first === regularPaymentCents ? summary : `${summary} (el primero, de ${formatMoney(first)})`;
}

/** Label and value of every condition, for the screens, the change review and the PDFs. */
export function describeConditions(quote: LoanQuote): [label: string, value: string][] {
  const { terms, installments, regularPaymentCents } = quote;
  const [first] = installments;
  const last = installments.at(-1);
  return [
    ['Método', METHOD_LABELS[terms.interest.method]],
    ['Interés ordinario', describeOrdinaryRate(quote)],
    ['Cargo por atraso', describeLateFee(terms.lateFee)],
    ['Pagos', describePayments(terms)],
    ['Frecuencia', describeFrequency(terms)],
    ['Inicio del préstamo', formatDate(terms.startDate)],
    ['Primer pago', formatDate(terms.firstPaymentDate)],
    ...(last ? ([['Vencimiento', formatDate(last.date)]] as [string, string][]) : []),
    ...(first && first.paymentCents !== regularPaymentCents
      ? ([['Primera cuota (por su fecha)', formatMoney(first.paymentCents)]] as [string, string][])
      : []),
    ...(last && last !== first && last.paymentCents !== regularPaymentCents
      ? ([['Última cuota (ajuste)', formatMoney(last.paymentCents)]] as [string, string][])
      : []),
  ];
}
