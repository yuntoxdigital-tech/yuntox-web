'use client';

import { useState, type ReactNode } from 'react';
import type { Installment, LoanQuote } from '@/shared/domain/loan';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { classNames } from '@/shared/lib/class-names';
import { Button } from './button';

const INITIAL_ROWS = 6;
/** Schedules can have 999 rows, so they are added in batches instead of all at once. */
const BATCH_SIZE = 60;

interface InstallmentTableProps {
  quote: LoanQuote;
  /** Extra last column, for example the payment status. */
  renderStatus?: (installment: Installment) => ReactNode;
}

const Cell = ({ isNumeric = false, children }: { isNumeric?: boolean; children: ReactNode }) => (
  <td className={classNames('px-3 py-3 whitespace-nowrap', isNumeric && 'text-right tabular-nums')}>
    {children}
  </td>
);

export function InstallmentTable({ quote, renderStatus }: InstallmentTableProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_ROWS);
  const { installments } = quote;
  const remaining = installments.length - visibleCount;
  const hasSplit = quote.terms.interest.method !== 'fixed';
  const numericHeaders = hasSplit ? ['Pago', 'Interés', 'Capital', 'Restante'] : ['Pago', 'Restante'];

  return (
    <div>
      <div
        role="region"
        aria-label="Tabla de pagos"
        tabIndex={0}
        className="relative overflow-x-auto rounded-control border border-line"
      >
        <table className="w-full text-sm">
          <thead className="bg-field text-left text-xs text-muted">
            <tr>
              <th scope="col" className="px-3 py-3">
                N.º
              </th>
              <th scope="col" className="px-3 py-3">
                Fecha
              </th>
              {numericHeaders.map((header) => (
                <th key={header} scope="col" className="px-3 py-3 text-right">
                  {header}
                </th>
              ))}
              {renderStatus ? (
                <th scope="col" className="px-3 py-3">
                  Estado
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {installments.slice(0, visibleCount).map((installment) => (
              <tr key={installment.number}>
                <Cell>{installment.number}</Cell>
                <Cell>{formatDate(installment.date)}</Cell>
                <Cell isNumeric>
                  <strong>{formatMoney(installment.paymentCents)}</strong>
                </Cell>
                {installment.split ? (
                  <>
                    <Cell isNumeric>{formatMoney(installment.split.interestCents)}</Cell>
                    <Cell isNumeric>{formatMoney(installment.split.principalCents)}</Cell>
                  </>
                ) : null}
                <Cell isNumeric>{formatMoney(installment.balanceCents)}</Cell>
                {renderStatus ? <Cell>{renderStatus(installment)}</Cell> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {remaining > 0 ? (
        <div className="mt-3 text-center">
          <Button variant="ghost" onClick={() => setVisibleCount(visibleCount + BATCH_SIZE)}>
            Mostrar más ({remaining} por ver)
          </Button>
        </div>
      ) : null}
    </div>
  );
}
