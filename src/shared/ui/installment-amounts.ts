import type { Installment } from '@/shared/domain/loan';

/**
 * Which columns fit the container; the rest are shown inside another cell. With compact text, four columns (no
 * interest split) fit from 17.5rem and six from 26rem. The extra status column needs 36rem.
 */
export const columnsFor = (hasStatus: boolean, hasSplit: boolean) => {
  if (hasStatus) return { wide: 'hidden @xl:table-cell', narrow: '@xl:hidden' };
  return hasSplit
    ? { wide: 'hidden @min-[26rem]:table-cell', narrow: '@min-[26rem]:hidden' }
    : { wide: 'hidden @min-[17.5rem]:table-cell', narrow: '@min-[17.5rem]:hidden' };
};

/** Six columns leave no room to spare from 26rem, and the same font is a few pixels wider on some systems. */
export const CELL = 'px-1.5 py-3 @min-[26rem]:px-1 @xl:px-2.5';

/** Below this width, as with very large text, number and date move into the amount cell. */
export const LEADING = 'px-1.5 py-3 @max-[16rem]:hidden @min-[26rem]:px-1 @xl:px-2.5';
export const TIGHT_ONLY = 'hidden @max-[16rem]:block';

interface Amount {
  label: string;
  cents: number;
  /** Text color that tells the column apart, on top of its heading. */
  className?: string;
}

export const splitAmounts = ({ split }: Pick<Installment, 'split'>): Amount[] =>
  split
    ? [
        { label: 'Interés', cents: split.interestCents, className: 'text-accent-strong' },
        { label: 'Capital', cents: split.principalCents },
      ]
    : [];

/** Amounts after the payment. The split exists only when interest is a rate. */
export const secondaryAmounts = (installment: Installment): Amount[] => [
  ...splitAmounts(installment),
  { label: installment.split ? 'Saldo' : 'Restante', cents: installment.balanceCents },
];
