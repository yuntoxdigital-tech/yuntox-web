import { fail, ok, type Result } from '@/shared/lib/result';
import { effectiveCount, monthsPerPeriod, paymentDate, termInMonths } from './calendar';
import { isLoanDate, isWithin, LOAN_LIMITS } from './limits';
import type { Installment, LoanInterest, LoanIssue, LoanQuote, LoanTerms } from './types';

type RateInterest = Extract<LoanInterest, { monthlyRateBps: number }>;

const BPS_PER_UNIT = 10_000;
/** The last payment settles the rounding. Beyond this share it would be a balloon payment. */
const MAX_LAST_PAYMENT_RATIO = 1.1;

const isInterestValid = (interest: LoanInterest): boolean =>
  interest.method === 'fixed'
    ? isWithin(interest.amountCents, LOAN_LIMITS.fixedInterestCents)
    : isWithin(interest.monthlyRateBps, LOAN_LIMITS.monthlyRateBps);

const isLateFeeValid = ({ lateFee }: LoanTerms): boolean =>
  lateFee.kind === 'daily'
    ? isWithin(lateFee.amountCents, LOAN_LIMITS.dailyLateFeeCents)
    : isWithin(lateFee.rateBps, LOAN_LIMITS.monthlyRateBps);

function findIssue(terms: LoanTerms): LoanIssue | null {
  if (!isWithin(terms.principalCents, LOAN_LIMITS.principalCents)) return 'principalOutOfRange';
  if (!isInterestValid(terms.interest)) return 'interestOutOfRange';
  if (!isLateFeeValid(terms)) return 'lateFeeOutOfRange';
  if (terms.frequency === 'custom' && !isWithin(terms.customDays, LOAN_LIMITS.customDays)) {
    return 'customDaysOutOfRange';
  }
  if (!isWithin(effectiveCount(terms), LOAN_LIMITS.installmentCount)) return 'installmentCountOutOfRange';
  if (!isLoanDate(terms.startDate) || !isLoanDate(terms.firstPaymentDate)) return 'datesOutOfRange';
  if (terms.firstPaymentDate <= terms.startDate) return 'firstPaymentNotAfterStart';
  if (!isLoanDate(paymentDate(terms, effectiveCount(terms) - 1))) return 'endOutOfRange';
  return null;
}

/** The last installment absorbs the rounding difference. */
function buildFixedInstallments(terms: LoanTerms, totalCents: number): Installment[] | LoanIssue {
  const count = effectiveCount(terms);
  if (totalCents < count * LOAN_LIMITS.minimumPaymentCents) return 'paymentTooSmall';

  const rounded = Math.round(totalCents / count);
  const lastPayment = totalCents - rounded * (count - 1);
  const regular = lastPayment < LOAN_LIMITS.minimumPaymentCents ? Math.floor(totalCents / count) : rounded;

  return Array.from({ length: count }, (_, index) => {
    const paidBefore = regular * index;
    const isLast = index === count - 1;
    return {
      number: index + 1,
      date: paymentDate(terms, index),
      paymentCents: isLast ? totalCents - paidBefore : regular,
      balanceCents: isLast ? 0 : totalCents - paidBefore - regular,
      split: null,
    };
  });
}

function levelPayment(
  principal: number,
  periodRate: number,
  count: number,
  method: RateInterest['method'],
): number {
  if (method === 'simple') return Math.round(principal / count + principal * periodRate);
  if (periodRate === 0) return Math.round(principal / count);
  return Math.round((principal * periodRate) / (1 - (1 + periodRate) ** -count));
}

function buildRateInstallments(terms: LoanTerms, interest: RateInterest): Installment[] | LoanIssue {
  const count = effectiveCount(terms);
  const periodRate = (interest.monthlyRateBps / BPS_PER_UNIT) * monthsPerPeriod(terms);
  const regular = levelPayment(terms.principalCents, periodRate, count, interest.method);
  const installments: Installment[] = [];
  let balance = terms.principalCents;

  for (let index = 0; index < count; index += 1) {
    const interestBase = interest.method === 'simple' ? terms.principalCents : balance;
    const interestCents = Math.round(interestBase * periodRate);
    const isLast = index === count - 1;
    const principalCents = isLast ? balance : regular - interestCents;
    // Rounding can leave long schedules without capital repayment or already settled before the end.
    if (principalCents <= 0 || principalCents > balance) return 'loanNeverAmortizes';
    if (principalCents + interestCents < LOAN_LIMITS.minimumPaymentCents) return 'paymentTooSmall';
    // One extra cent per installment is plain rounding, which weighs more on very small payments.
    if (principalCents + interestCents > regular * MAX_LAST_PAYMENT_RATIO + count)
      return 'loanNeverAmortizes';
    balance -= principalCents;
    installments.push({
      number: index + 1,
      date: paymentDate(terms, index),
      paymentCents: principalCents + interestCents,
      balanceCents: balance,
      split: { interestCents, principalCents },
    });
  }
  return installments;
}

const flatMonthlyRateBps = (terms: LoanTerms, interestCents: number): number =>
  Math.round(((interestCents / terms.principalCents) * BPS_PER_UNIT) / termInMonths(terms));

/** Illustrative calculation for the demo. In production the backend is the only source of truth. */
export function calculateQuote(terms: LoanTerms): Result<LoanQuote, LoanIssue> {
  const issue = findIssue(terms);
  if (issue) return fail(issue);

  const { interest, principalCents } = terms;
  const installments =
    interest.method === 'fixed'
      ? buildFixedInstallments(terms, principalCents + interest.amountCents)
      : buildRateInstallments(terms, interest);
  if (typeof installments === 'string') return fail(installments);

  const totalCents = installments.reduce((sum, { paymentCents }) => sum + paymentCents, 0);
  const interestCents = totalCents - principalCents;
  return ok({
    terms,
    installments,
    regularPaymentCents: installments[0]?.paymentCents ?? 0,
    interestCents,
    totalCents,
    monthlyRateBps:
      interest.method === 'fixed' ? flatMonthlyRateBps(terms, interestCents) : interest.monthlyRateBps,
  });
}
