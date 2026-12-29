import { isIsoDate, type IsoDate } from '@/shared/lib/dates';

/** Prototype limits. The backend must confirm the definitive values. */
export const LOAN_LIMITS = {
  principalCents: { min: 20_000, max: 30_000_000 },
  fixedInterestCents: { min: 0, max: 9_999_999 },
  dailyLateFeeCents: { min: 0, max: 9_999 },
  /** The ordinary rate is open: this only keeps the amounts from overflowing. */
  periodRateBps: { min: 0, max: 999_999 },
  /** The late fee written as a percentage (0 % to 36 %). */
  monthlyRateBps: { min: 0, max: 3_600 },
  installmentCount: { min: 1, max: 999 },
  customDays: { min: 1, max: 365 },
  minimumPaymentCents: 100,
} as const;

const DATE_RANGE = { min: '2000-01-01', max: '2099-12-31' } as const;

/** Monthly equivalent that triggers an informative warning. It is not a legal limit. */
export const HIGH_MONTHLY_RATE_BPS = 300;

export interface Range {
  readonly min: number;
  readonly max: number;
}

export const isLoanDate = (text: string): text is IsoDate =>
  isIsoDate(text) && text >= DATE_RANGE.min && text <= DATE_RANGE.max;

export const isWithin = (value: number, { min, max }: Range): boolean => value >= min && value <= max;
