import type { Installment } from '@/shared/domain/loan';
import { installmentTotals } from '@/shared/domain/loan';
import { classNames } from '@/shared/lib/class-names';
import { formatMoney } from '@/shared/lib/money';
import { CELL, columnsFor, LEADING, splitAmounts, TIGHT_ONLY } from './installment-amounts';

interface TotalsRowProps {
  installments: readonly Installment[];
  hasStatus: boolean;
}

/** Sums the whole schedule, also the rows that are not shown yet. */
export function TotalsRow({ installments, hasStatus }: TotalsRowProps) {
  const totals = installmentTotals(installments);
  const amounts = splitAmounts(totals);
  const columns = columnsFor(hasStatus, amounts.length > 0);
  return (
    <tfoot className="border-t border-line bg-field font-semibold">
      <tr className="align-top">
        <th scope="row" colSpan={2} className={classNames(LEADING, 'text-left')}>
          Totales
        </th>
        <td className={classNames(CELL, 'text-right tabular-nums')}>
          <span className={classNames(TIGHT_ONLY, 'text-xs')}>Totales</span>
          {formatMoney(totals.paymentCents)}
          {amounts.map(({ label, cents, className }) => (
            <span key={label} className={classNames('mt-0.5 block text-xs', columns.narrow, className)}>
              {label} {formatMoney(cents)}
            </span>
          ))}
        </td>
        {amounts.map(({ label, cents, className }) => (
          <td key={label} className={classNames(columns.wide, CELL, 'text-right tabular-nums', className)}>
            {formatMoney(cents)}
          </td>
        ))}
        {/* The balance and the status have no total. */}
        <td className={columns.wide} />
        {hasStatus ? <td className={columns.wide} /> : null}
      </tr>
    </tfoot>
  );
}
