'use client';

import { useState, type ReactNode } from 'react';
import type { Installment, LoanQuote } from '@/shared/domain/loan';
import { classNames } from '@/shared/lib/class-names';
import { Button } from './button';
import { secondaryAmounts, WIDE_ONLY } from './installment-amounts';
import { Row } from './installment-row';

const INITIAL_ROWS = 6;

/** Schedules can have 999 rows, so they are added in batches instead of all at once. */
const BATCH_SIZE = 60;

interface InstallmentTableProps {
  quote: LoanQuote;
  /** Extra information, for example the payment status. */
  renderStatus?: (installment: Installment) => ReactNode;
}

/** The layout depends on the width of the container, because the table also lives in half-page columns. */
export function InstallmentTable({ quote, renderStatus }: InstallmentTableProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_ROWS);
  const { installments } = quote;
  const [first] = installments;
  const remaining = installments.length - visibleCount;

  return (
    <div className="@container">
      <div className="relative overflow-x-auto rounded-control border border-line">
        <table className="w-full text-sm">
          <caption className="sr-only">Tabla de pagos</caption>
          <thead className="bg-field text-left text-xs text-muted">
            <tr>
              <th scope="col" className="px-2 py-3 @sm:px-3">
                N.º
              </th>
              <th scope="col" className="px-2 py-3 @sm:px-3">
                Fecha
              </th>
              <th scope="col" className="px-2 py-3 text-right @sm:px-3">
                Pago
              </th>
              {(first ? secondaryAmounts(first) : []).map(({ label }) => (
                <th
                  key={label}
                  scope="col"
                  className={classNames(WIDE_ONLY, 'px-2 py-3 text-right @sm:px-3')}
                >
                  {label}
                </th>
              ))}
              {renderStatus ? (
                <th scope="col" className={classNames(WIDE_ONLY, 'px-2 py-3 @sm:px-3')}>
                  Estado
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {installments.slice(0, visibleCount).map((installment) => (
              <Row key={installment.number} installment={installment} status={renderStatus?.(installment)} />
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
