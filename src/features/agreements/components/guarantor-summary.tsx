import { describeFrequency, describePayments, displayName, type LoanQuote } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { Badge } from '@/shared/ui/badge';

/** The amount, the total and the payments in one card. */
export function GuarantorSummary({ folio, quote }: { folio: string; quote: LoanQuote }) {
  const { terms, regularPaymentCents } = quote;
  const [count, noun] = describePayments(terms).split(' ');
  const every =
    terms.frequency === 'custom' || terms.frequency === 'single'
      ? ''
      : ` ${describeFrequency(terms).toLowerCase()}${count === '1' ? '' : 'es'}`;
  return (
    // Solid, as every total of the web.
    <section
      aria-labelledby="guarantor-amount"
      className="rounded-card bg-primary p-[min(1.25rem,6vw)] text-white sm:p-6"
    >
      <h2 id="guarantor-amount" className="mb-3 font-extrabold">
        Monto del acuerdo
      </h2>
      <div className="space-y-2 wrap-anywhere">
        <p className="text-[clamp(1.75rem,10vw,2.5rem)] font-extrabold tracking-tight tabular-nums">
          {formatMoney(terms.principalCents)} <span className="text-base">MXN</span>
        </p>
        <p className="font-semibold">Total a pagar {formatMoney(quote.totalCents)} MXN</p>
        <p className="text-sm">
          {count} {noun}
          {every} de {formatMoney(regularPaymentCents)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge tone="primary">{displayName(terms)}</Badge>
          <Badge tone="neutral">Folio {folio}</Badge>
        </div>
      </div>
    </section>
  );
}
