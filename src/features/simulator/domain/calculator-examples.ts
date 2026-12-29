import { calculateQuote, type LoanInterest, type LoanQuote } from '@/shared/domain/loan';
import { formatMoney, formatShortMoney } from '@/shared/lib/money';
import { formatRate } from '@/shared/lib/rate';
import type { CalculatorType } from './loan-form-values';

const PRINCIPAL_CENTS = 1_000_000;
const PAYMENTS = 12;
const FIXED_INTEREST_CENTS = 150_000;
const RATE_BPS = 133;

/** The dates only have to be valid: a monthly schedule pays the same whenever it starts. */
function exampleQuote(interest: LoanInterest): LoanQuote {
  const result = calculateQuote({
    name: '',
    principalCents: PRINCIPAL_CENTS,
    interest,
    lateFee: { kind: 'daily', amountCents: 0 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: PAYMENTS,
    startDate: '2027-01-01',
    firstPaymentDate: '2027-02-01',
  });
  if (!result.ok) throw new Error(`Invalid example: ${result.error}`);
  return result.value;
}

const popular = exampleQuote({ method: 'fixed', amountCents: FIXED_INTEREST_CENTS });
const financial = exampleQuote({ method: 'simple', periodRateBps: RATE_BPS });
const principal = formatShortMoney(PRINCIPAL_CENTS);
const interest = formatShortMoney(FIXED_INTEREST_CENTS);
const popularResult = `${formatMoney(popular.totalCents)} en total, unos ${formatMoney(popular.regularPaymentCents)} por pago.`;

/** Who the person is in the agreement. The simulator speaks to whoever lends. */
export type Perspective = 'lender' | 'borrower';

const FINANCIAL = `${principal} en ${PAYMENTS} pagos con ${formatRate(RATE_BPS)} mensual de interés simple → cuota ${formatMoney(financial.regularPaymentCents)} · interés total ${formatMoney(financial.interestCents)}.`;

const EXAMPLES: Readonly<Record<Perspective, Record<CalculatorType, string>>> = {
  lender: {
    popular: `Prestas ${principal} en ${PAYMENTS} pagos y quieres ganar ${interest} → tu conocido paga ${popularResult}`,
    financial: FINANCIAL,
  },
  borrower: {
    popular: `Pides ${principal} en ${PAYMENTS} pagos y aceptas ${interest} de interés → pagas ${popularResult}`,
    financial: FINANCIAL,
  },
};

export const calculatorExample = (type: CalculatorType, perspective: Perspective): string =>
  EXAMPLES[perspective][type];
