'use client';

import { useState, type ReactNode } from 'react';
import type { Installment, LoanQuote } from '@/shared/domain/loan';
import { classNames } from '@/shared/lib/class-names';
import { INITIAL_ROWS, MoreRows } from './installment-more-rows';
import { CELL, columnsFor, LEADING, secondaryAmounts } from './installment-amounts';
import { Row } from './installment-row';
import { TotalsRow } from './installment-totals-row';

interface InstallmentTableProps {
  quote: LoanQuote;
  /** Extra information, for example the payment status. */
  renderStatus?: (installment: Installment) => ReactNode;
  /** One button opens the whole schedule and closes it, instead of adding rows in batches. */
  isCollapsible?: boolean;
  /** Every row from the start, for who has to see the whole schedule. */
  isFull?: boolean;
  /** Tells apart two schedules on the same screen. */
  label?: string;
}

/** The layout depends on the width of the container, because the table also lives in half-page columns. */
export function InstallmentTable({
  quote,
  renderStatus,
  isCollapsible,
  isFull,
  label = 'Tabla de pagos',
}: InstallmentTableProps) {
  const { installments } = quote;
  const [visibleCount, setVisibleCount] = useState(isFull ? installments.length : INITIAL_ROWS);
  const [first] = installments;
  const hasStatus = Boolean(renderStatus);
  const columns = columnsFor(hasStatus, Boolean(first?.split));

  return (
    <div className="@container">
      {/* Focusable, so a schedule with very long amounts can be scrolled with the keyboard. */}
      <div
        role="region"
        aria-label={label}
        tabIndex={0}
        className="relative overflow-x-auto rounded-control border border-line"
      >
        <table
          className={classNames(
            'w-full text-sm wrap-break-word @min-[26rem]:text-xs @xl:text-sm',
            !first?.split && !hasStatus && '@min-[17.5rem]:text-xs',
          )}
        >
          <caption className="sr-only">{label}</caption>
          <thead className="bg-field text-left text-xs text-muted">
            <tr>
              <th scope="col" className={LEADING}>
                N.º
              </th>
              <th scope="col" className={LEADING}>
                Fecha
              </th>
              <th scope="col" className={classNames(CELL, 'text-right')}>
                Pago
              </th>
              {(first ? secondaryAmounts(first) : []).map(({ label }) => (
                <th key={label} scope="col" className={classNames(columns.wide, CELL, 'text-right')}>
                  {label}
                </th>
              ))}
              {renderStatus ? (
                <th scope="col" className={classNames(columns.wide, CELL)}>
                  Estado
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {installments.slice(0, visibleCount).map((installment) => (
              <Row
                key={installment.number}
                installment={installment}
                status={renderStatus?.(installment)}
                columns={columns}
              />
            ))}
          </tbody>
          <TotalsRow installments={installments} hasStatus={hasStatus} />
        </table>
      </div>
      {isFull ? null : (
        <MoreRows
          total={installments.length}
          visible={visibleCount}
          isCollapsible={isCollapsible}
          onChange={setVisibleCount}
        />
      )}
    </div>
  );
}
