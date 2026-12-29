'use client';

import { type ReactNode } from 'react';
import type { Installment } from '@/shared/domain/loan';
import { classNames } from '@/shared/lib/class-names';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { CELL, type columnsFor, LEADING, secondaryAmounts, TIGHT_ONLY } from './installment-amounts';

interface RowProps {
  installment: Installment;
  status: ReactNode;
  columns: ReturnType<typeof columnsFor>;
}

export const Row = ({ installment, status, columns }: RowProps) => (
  <tr className="align-top">
    <td className={classNames(LEADING, 'tabular-nums')}>{installment.number}</td>
    <td className={classNames(LEADING, '@xl:whitespace-nowrap')}>
      {formatDate(installment.date)}
      {status ? <div className={classNames('mt-1.5', columns.narrow)}>{status}</div> : null}
    </td>
    <td className={classNames(CELL, 'text-right tabular-nums')}>
      <span className={classNames(TIGHT_ONLY, 'text-xs text-muted')}>
        {installment.number} · {formatDate(installment.date)}
      </span>
      <span className="font-semibold">{formatMoney(installment.paymentCents)}</span>
      {secondaryAmounts(installment).map(({ label, cents, className }) => (
        <span
          key={label}
          className={classNames('mt-0.5 block text-xs', columns.narrow, className ?? 'text-muted')}
        >
          {label} {formatMoney(cents)}
        </span>
      ))}
      {/* The date cell of a very narrow table is hidden, so its status comes here. */}
      {status ? <div className={classNames(TIGHT_ONLY, 'mt-1.5')}>{status}</div> : null}
    </td>
    {secondaryAmounts(installment).map(({ label, cents, className }) => (
      <td key={label} className={classNames(columns.wide, CELL, 'text-right tabular-nums', className)}>
        {formatMoney(cents)}
      </td>
    ))}
    {status ? <td className={classNames(columns.wide, CELL)}>{status}</td> : null}
  </tr>
);
