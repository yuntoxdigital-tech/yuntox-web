'use client';

import type { Installment } from '@/shared/domain/loan';

/** Columns that a narrow table shows inside another cell instead. */
export const WIDE_ONLY = 'hidden @xl:table-cell';

interface Amount {
  label: string;
  cents: number;
}

/** Amounts after the payment. The split exists only when interest is a rate. */
export const secondaryAmounts = ({ split, balanceCents }: Installment): Amount[] => [
  ...(split
    ? [
        { label: 'Interés', cents: split.interestCents },
        { label: 'Capital', cents: split.principalCents },
      ]
    : []),
  { label: 'Restante', cents: balanceCents },
];
