import { fail, ok, type Result } from '@/shared/lib/result';
import { effectiveCount, monthlyEquivalentBps, paymentDate, termInMonths } from './calendar';
import { isLoanDate, isWithin, LOAN_LIMITS } from './limits';
import type { Installment, LoanInterest, LoanIssue, LoanQuote, LoanTerms } from './types';

type RateInterest = Extract<LoanInterest, { periodRateBps: number }>;
type Schedule = Pick<LoanQuote, 'regularPaymentCents' | 'installments'>;

export const BPS_PER_UNIT = 10_000;
/** The last payment settles the rounding. Beyond this share it would be a balloon payment. */
const MAX_LAST_PAYMENT_RATIO = 1.1;

const isInterestValid = (terms: LoanTerms): boolean =>
  terms.interest.method === 'fixed'
    ? isWithin(terms.interest.amountCents, LOAN_LIMITS.fixedInterestCents)
    : isWithin(terms.interest.periodRateBps, LOAN_LIMITS.periodRateBps);

const isLateFeeValid = ({ lateFee }: LoanTerms): boolean =>
  lateFee.kind === 'daily'
    ? isWithin(lateFee.amountCents, LOAN_LIMITS.dailyLateFeeCents)
    : isWithin(lateFee.rateBps, LOAN_LIMITS.monthlyRateBps);

function findIssue(terms: LoanTerms): LoanIssue | null {
  if (!isWithin(terms.principalCents, LOAN_LIMITS.principalCents)) return 'principalOutOfRange';
  if (!isLateFeeValid(terms)) return 'lateFeeOutOfRange';
  if (terms.frequency === 'custom' && !isWithin(terms.customDays, LOAN_LIMITS.customDays)) {
    return 'customDaysOutOfRange';
  }
  if (!isWithin(effectiveCount(terms), LOAN_LIMITS.installmentCount)) return 'installmentCountOutOfRange';
  if (!isLoanDate(terms.startDate) || !isLoanDate(terms.firstPaymentDate)) return 'datesOutOfRange';
  if (terms.firstPaymentDate <= terms.startDate) return 'firstPaymentNotAfterStart';
  if (!isInterestValid(terms)) return 'interestOutOfRange';
  if (!isLoanDate(paymentDate(terms, effectiveCount(terms) - 1))) return 'endOutOfRange';
  return null;
}

/** The last installment absorbs the rounding difference. */
function buildFixedSchedule(terms: LoanTerms, totalCents: number): Schedule | LoanIssue {
  const count = effectiveCount(terms);
  if (totalCents < count * LOAN_LIMITS.minimumPaymentCents) return 'paymentTooSmall';

  const regular = equalShare(totalCents, count);
  const installments = Array.from({ length: count }, (_, index) => {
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
  return { regularPaymentCents: regular, installments };
}

/** Equal parts of an amount. Rounds down when rounding up would leave nothing for the last part. */
function equalShare(cents: number, count: number): number {
  const rounded = Math.round(cents / count);
  return cents - rounded * (count - 1) < LOAN_LIMITS.minimumPaymentCents
    ? Math.floor(cents / count)
    : rounded;
}

function levelPayment(
  principal: number,
  periodRate: number,
  count: number,
  method: RateInterest['method'],
): number {
  if (method === 'simple') return equalShare(principal, count) + Math.round(principal * periodRate);
  if (periodRate === 0) return equalShare(principal, count);
  return Math.round((principal * periodRate) / (1 - (1 + periodRate) ** -count));
}

/** Every period charges the written rate. A longer or shorter wait for the first payment changes nothing. */
function buildRateSchedule(terms: LoanTerms, interest: RateInterest): Schedule | LoanIssue {
  const count = effectiveCount(terms);
  const periodRate = interest.periodRateBps / BPS_PER_UNIT;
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
    // One extra cent per installment is plain rounding, which weighs more on very small payments.
    if (principalCents + interestCents > regular * MAX_LAST_PAYMENT_RATIO + count)
      return 'loanNeverAmortizes';
    if (principalCents + interestCents < LOAN_LIMITS.minimumPaymentCents) return 'paymentTooSmall';
    balance -= principalCents;
    installments.push({
      number: index + 1,
      date: paymentDate(terms, index),
      paymentCents: principalCents + interestCents,
      balanceCents: balance,
      split: { interestCents, principalCents },
    });
  }
  // A single installment is the regular one, whatever float rounding says about the level payment.
  const [first] = installments;
  return { regularPaymentCents: count === 1 && first ? first.paymentCents : regular, installments };
}

const flatMonthlyRateBps = (terms: LoanTerms, interestCents: number): number =>
  Math.round(((interestCents / terms.principalCents) * BPS_PER_UNIT) / termInMonths(terms));

/** Sum of every column, as shown below the schedule. */
export function installmentTotals(installments: readonly Installment[]): Pick<Installment, 'split'> & {
  paymentCents: number;
} {
  const sum = (amount: (installment: Installment) => number): number =>
    installments.reduce((total, installment) => total + amount(installment), 0);
  return {
    paymentCents: sum(({ paymentCents }) => paymentCents),
    split: installments[0]?.split
      ? {
          interestCents: sum(({ split }) => split?.interestCents ?? 0),
          principalCents: sum(({ split }) => split?.principalCents ?? 0),
        }
      : null,
  };
}

/** What people see before saving. In production the API calculates again and decides the saved amounts. */
export function calculateQuote(terms: LoanTerms): Result<LoanQuote, LoanIssue> {
  const issue = findIssue(terms);
  if (issue) return fail(issue);

  const { interest, principalCents } = terms;
  const schedule =
    interest.method === 'fixed'
      ? buildFixedSchedule(terms, principalCents + interest.amountCents)
      : buildRateSchedule(terms, interest);
  if (typeof schedule === 'string') return fail(schedule);

  const { installments, regularPaymentCents } = schedule;
  const totalCents = installments.reduce((sum, { paymentCents }) => sum + paymentCents, 0);
  const interestCents = totalCents - principalCents;
  return ok({
    terms,
    installments,
    regularPaymentCents,
    interestCents,
    totalCents,
    monthlyRateBps:
      interest.method === 'fixed'
        ? flatMonthlyRateBps(terms, interestCents)
        : Math.round(monthlyEquivalentBps(terms, interest.periodRateBps)),
  });
}
