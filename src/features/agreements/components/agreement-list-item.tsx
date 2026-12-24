import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { ROUTES } from '@/shared/config/routes';
import { describeFrequency, describePayments, displayName } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { STATUS_COPY } from '../domain/labels';
import { currentStatus } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { StatusBadge } from './status-badge';

export const AgreementListItem = ({ agreement }: { agreement: Agreement }) => {
  const { folio, counterpartyName, quote, isExample } = agreement;
  const status = currentStatus(agreement, businessDate());
  return (
    <li>
      <Link
        href={ROUTES.agreement(folio)}
        className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-field sm:px-5"
      >
        <span className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <span className="min-w-0">
            <span className="block truncate font-extrabold">{displayName(quote.terms)}</span>
            <span className="mt-0.5 block text-sm wrap-anywhere text-muted">
              {counterpartyName} · {folio}
              {isExample ? ' · Ejemplo ficticio' : ''}
            </span>
          </span>
          <span className="sm:text-right">
            <span className="block font-extrabold tabular-nums">
              {formatMoney(quote.terms.principalCents)}
            </span>
            <span className="block text-sm text-muted">
              {describePayments(quote.terms)} · {describeFrequency(quote.terms)}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <StatusBadge status={status} />
            <span className="text-sm text-muted">{STATUS_COPY[status].summary}</span>
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
      </Link>
    </li>
  );
};
