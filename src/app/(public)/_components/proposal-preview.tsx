import { StatusBadge } from '@/features/agreements/components/status-badge';
import { calculateQuote, displayName } from '@/shared/domain/loan';
import { addMonths, formatDate, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { LoanTotal } from '@/shared/ui/loan-summary';

const VISIBLE_PAYMENTS = 3;

/** Real calculation with fictional data, so the page shows the product instead of a drawing of it. */
export function ProposalPreview({ today }: { today: IsoDate }) {
  const result = calculateQuote({
    name: 'Préstamo para remodelación',
    principalCents: 1_000_000,
    interest: { method: 'fixed', amountCents: 150_000 },
    lateFee: { kind: 'daily', amountCents: 1_000 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: 12,
    startDate: today,
    firstPaymentDate: addMonths(today, 1),
  });
  if (!result.ok) return null;
  const { value: quote } = result;

  return (
    <figure className="rounded-card bg-field p-[min(1rem,4.5vw)] sm:p-8">
      <div className="rounded-card bg-white p-[min(1.25rem,5.6vw)] shadow-raised sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-32">
            <p className="font-extrabold">{displayName(quote.terms)}</p>
            <p className="text-sm text-muted">Para Daniela García</p>
          </div>
          <StatusBadge status="accepted" />
        </div>
        <LoanTotal quote={quote} />
        <ul className="mt-3 divide-y divide-line text-sm">
          {quote.installments.slice(0, VISIBLE_PAYMENTS).map(({ number, date, paymentCents }) => (
            <li key={number} className="flex flex-wrap justify-between gap-x-4 py-3">
              <span className="text-muted">
                Pago {number} · {formatDate(date)}
              </span>
              <strong className="font-semibold tabular-nums">{formatMoney(paymentCents)}</strong>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-center text-sm text-muted">Ejemplo con datos ficticios.</figcaption>
    </figure>
  );
}
