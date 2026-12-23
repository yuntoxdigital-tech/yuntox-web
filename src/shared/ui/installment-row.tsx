'use client';

import { type ReactNode } from 'react';
import type { Installment } from '@/shared/domain/loan';
import { classNames } from '@/shared/lib/class-names';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { secondaryAmounts, WIDE_ONLY } from './installment-amounts';

interface RowProps {
  installment: Installment;
  status: ReactNode;
}

export const Row = ({ installment, status }: RowProps) => (
  <tr className="align-top">
    <td className="px-2 py-3 tabular-nums @sm:px-3">{installment.number}</td>
    <td className="px-2 py-3 @sm:px-3 @xl:whitespace-nowrap">
      {formatDate(installment.date)}
      {status ? <div className="mt-1.5 @xl:hidden">{status}</div> : null}
    </td>
    <td className="px-2 py-3 text-right tabular-nums @sm:px-3">
      <span className="font-semibold">{formatMoney(installment.paymentCents)}</span>
      {secondaryAmounts(installment).map(({ label, cents }) => (
        <span key={label} className="mt-0.5 block text-xs text-muted @xl:hidden">
          {label} {formatMoney(cents)}
        </span>
      ))}
    </td>
    {secondaryAmounts(installment).map(({ label, cents }) => (
      <td key={label} className={classNames(WIDE_ONLY, 'px-2 py-3 text-right tabular-nums @sm:px-3')}>
        {formatMoney(cents)}
      </td>
    ))}
    {status ? <td className={classNames(WIDE_ONLY, 'px-2 py-3 @sm:px-3')}>{status}</td> : null}
  </tr>
);
