import { addDays, addMonths, daysBetween, monthsBetween, type IsoDate } from '@/shared/lib/dates';
import type { LoanTerms, PaymentFrequency } from './types';

type Schedule = Pick<
  LoanTerms,
  'frequency' | 'customDays' | 'installmentCount' | 'startDate' | 'firstPaymentDate'
>;

/** Reference month of the late fee equivalence. */
export const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;

const fixedDays = (frequency: PaymentFrequency, customDays: number): number | null => {
  switch (frequency) {
    case 'weekly':
      return 7;
    case 'every15Days':
      return 15;
    case 'custom':
      return customDays;
    case 'monthly':
    case 'single':
      return null;
  }
};

const advance = (
  date: IsoDate,
  periods: number,
  frequency: PaymentFrequency,
  customDays: number,
): IsoDate => {
  const days = fixedDays(frequency, customDays);
  return days === null ? addMonths(date, periods) : addDays(date, days * periods);
};

export const effectiveCount = ({ frequency, installmentCount }: Schedule): number =>
  frequency === 'single' ? 1 : installmentCount;

export const suggestFirstPayment = (
  start: IsoDate,
  frequency: PaymentFrequency,
  customDays: number,
): IsoDate => advance(start, 1, frequency, customDays);

export const paymentDate = (schedule: Schedule, index: number): IsoDate =>
  advance(schedule.firstPaymentDate, index, schedule.frequency, schedule.customDays);

export const termInMonths = (schedule: Schedule): number =>
  monthsBetween(schedule.startDate, paymentDate(schedule, effectiveCount(schedule) - 1));

/** How many periods of the written rate fit in a year. A single payment is one period of its own length. */
function periodsPerYear({ frequency, customDays, startDate, firstPaymentDate }: Schedule): number {
  switch (frequency) {
    case 'weekly':
      return 52;
    case 'every15Days':
      return 24;
    case 'monthly':
      return 12;
    case 'custom':
      return DAYS_PER_YEAR / customDays;
    case 'single':
      return DAYS_PER_YEAR / daysBetween(startDate, firstPaymentDate);
  }
}

/** A period rate as a monthly one: its yearly equivalent divided by 12. */
export const monthlyEquivalentBps = (schedule: Schedule, periodRateBps: number): number =>
  (periodRateBps * periodsPerYear(schedule)) / 12;
