import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { describeConditions, describeFrequency, type LoanQuote } from '@/shared/domain/loan';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { formatRate } from '@/shared/lib/rate';
import { Card } from '@/shared/ui/card';
import { protectionOf, type SafeguardId } from '../domain/safeguards';

/** The six figures people compare, in two columns when they fit. */
export function FinancialConditions({
  quote,
  safeguards,
  showsPaymentDates,
  children,
}: {
  quote: LoanQuote;
  safeguards: readonly SafeguardId[];
  /** First and last payment, in place of the due date. */
  showsPaymentDates?: boolean;
  children?: ReactNode;
}) {
  const { terms, installments, monthlyRateBps } = quote;
  const { lateFee, interest } = terms;
  const last = installments.at(-1);
  const lastDate = last ? formatDate(last.date) : '—';
  const dates: [string, string][] = showsPaymentDates
    ? [
        ['Primer pago', formatDate(terms.firstPaymentDate)],
        ['Último pago', lastDate],
      ]
    : [['Fecha de vencimiento', lastDate]];
  const items = [
    ['Frecuencia', describeFrequency(terms)],
    ['Número de pagos', String(installments.length)],
    ...dates,
    [
      'Tasa ordinaria',
      `${formatRate(monthlyRateBps)} mensual${interest.method === 'fixed' ? ' aprox.' : ''}`,
    ],
    [
      'Tasa moratoria',
      lateFee.kind === 'daily'
        ? `${formatMoney(lateFee.amountCents)} por día`
        : `${formatRate(lateFee.rateBps)} mensual`,
    ],
    // The label of the row already says "Protección".
    ['Protección', protectionOf(safeguards).label.replace('Protección ', '')],
  ] as [string, string][];
  // The first condition names the method: fixed in pesos, simple or compound.
  const method = describeConditions(quote)[0]?.[1];
  return (
    <Card title="Condiciones financieras" description={method}>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-x-4 gap-y-4 text-sm">
        {items.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted">{label}</dt>
            <dd className="flex items-center gap-1.5 font-semibold wrap-break-word tabular-nums">
              {value}
              {label === 'Protección' ? (
                <ShieldCheck aria-hidden className="size-4 shrink-0 text-primary" />
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </Card>
  );
}
