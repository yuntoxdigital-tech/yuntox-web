import { addDays, addMonths, daysBetween, monthsBetween, type IsoDate } from '@/shared/lib/dates';
import type { LoanTerms, PaymentFrequency } from './types';

type Schedule = Pick<
  LoanTerms,
  'frequency' | 'customDays' | 'installmentCount' | 'startDate' | 'firstPaymentDate'
>;

/** Reference month used to turn days into a share of a monthly rate. */
export const DAYS_PER_MONTH = 30;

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

/** Length of one period in months, used to prorate a monthly rate. */
export function monthsPerPeriod(schedule: Schedule): number {
  if (schedule.frequency === 'single') return monthsBetween(schedule.startDate, schedule.firstPaymentDate);
  const days = fixedDays(schedule.frequency, schedule.customDays);
  return days === null ? 1 : days / DAYS_PER_MONTH;
}

/** Real length in months from the start to the first payment, which people can choose freely. */
export function firstPeriodInMonths({
  frequency,
  customDays,
  startDate,
  firstPaymentDate,
}: Schedule): number {
  return fixedDays(frequency, customDays) === null
    ? monthsBetween(startDate, firstPaymentDate)
    : daysBetween(startDate, firstPaymentDate) / DAYS_PER_MONTH;
}
