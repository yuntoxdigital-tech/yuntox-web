import { CircleCheck, UserRound } from 'lucide-react';
import { useId } from 'react';
import { capitalize } from '@/shared/lib/capitalize';
import { displayName } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Badge } from '@/shared/ui/badge';
import { counterpartName, currentStatus } from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { StatusBadge } from './status-badge';

/** Which agreement this is and how much was agreed, before any of its figures. */
export function AgreementHeadline({ agreement, amountLabel }: { agreement: Agreement; amountLabel: string }) {
  const titleId = useId();
  const { folio, quote, safeguards } = agreement;
  const name = counterpartName(agreement);
  const documents = safeguards.filter((id) => SAFEGUARDS[id].kind === 'document');
  const calculator = quote.terms.interest.method === 'fixed' ? 'popular' : 'financiera';
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-card border border-t-4 border-line border-t-popular bg-white p-[min(1.25rem,6vw)] shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id={titleId} className="min-w-0 text-[min(1.125rem,9vw)] font-extrabold wrap-anywhere text-navy">
          {displayName(quote.terms)}
        </h2>
        <StatusBadge status={currentStatus(agreement, businessDate())} />
      </div>
      <p className="mt-2 flex items-start gap-2 text-sm text-muted">
        <UserRound aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        <span className="min-w-0 wrap-anywhere">
          {capitalize(name)} · Folio {folio}
        </span>
      </p>
      <p className="mt-4 text-xs font-semibold tracking-wide text-muted uppercase">{amountLabel}</p>
      <p className="text-[min(2.25rem,9vw)] font-extrabold tracking-tight text-primary tabular-nums">
        <span className="whitespace-nowrap">{formatMoney(quote.terms.principalCents)}</span>{' '}
        <span className="text-base">MXN</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="primary">Calculadora {calculator}</Badge>
        {documents.map((id) => (
          <Badge key={id} tone="primary" icon={CircleCheck}>
            {SAFEGUARDS[id].label}
          </Badge>
        ))}
      </div>
    </section>
  );
}
