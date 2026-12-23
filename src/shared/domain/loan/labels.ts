import { formatMoney } from '@/shared/lib/money';
import { formatRate } from '@/shared/lib/rate';
import { effectiveCount } from './calendar';
import type { InterestMethod, LateFee, LoanIssue, LoanQuote, LoanTerms, PaymentFrequency } from './types';

export const FREQUENCY_LABELS: Record<PaymentFrequency, string> = {
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
  single: 'Un pago',
  custom: 'Personalizado',
};

export const METHOD_LABELS: Record<InterestMethod, string> = {
  fixed: 'Interés fijo en pesos',
  simple: 'Interés simple',
  compound: 'Interés compuesto',
};

export const LOAN_ISSUE_MESSAGES: Record<LoanIssue, string> = {
  principalOutOfRange: 'El monto debe estar entre $200 y $300,000 MXN.',
  interestOutOfRange: 'Revisa el interés: está fuera del rango permitido.',
  lateFeeOutOfRange: 'Revisa el cargo por atraso: está fuera del rango permitido.',
  customDaysOutOfRange: 'Elige una frecuencia de 1 a 365 días.',
  installmentCountOutOfRange: 'Elige de 1 a 999 pagos.',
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

export const describeOrdinaryRate = ({ terms, monthlyRateBps }: LoanQuote): string =>
  `${formatRate(monthlyRateBps)} mensual${terms.interest.method === 'fixed' ? ' aprox.' : ''}`;

export const describeLateFee = (lateFee: LateFee): string =>
  lateFee.kind === 'daily'
    ? `${formatMoney(lateFee.amountCents)} por día`
    : `${formatRate(lateFee.rateBps)} mensual sobre saldo vencido`;
