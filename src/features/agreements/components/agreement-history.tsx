import { describePayments, displayName } from '@/shared/domain/loan';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { Card } from '@/shared/ui/card';
import { describeEvent } from '../domain/labels';
import type { Agreement } from '../domain/types';

const dayOf = (instant: string): string => formatDate(businessDate(new Date(instant)));

export const AgreementHistory = ({
  agreement: { events, revisions, version, createdAt },
}: {
  agreement: Agreement;
}) => (
  <Card title="Historial" description={`Versión actual: ${version}.`}>
    {revisions.length ? (
      <ul className="mb-5 space-y-3">
        {revisions.map(({ version: previous, quote, counterpartyName, replacedAt }) => (
          <li key={previous} className="rounded-control bg-field p-4 text-sm">
            <p className="font-semibold">
              Versión {previous} · sustituida el {dayOf(replacedAt)}
            </p>
            <p className="mt-1 wrap-anywhere text-muted">
              {displayName(quote.terms)} · {counterpartyName} · {formatMoney(quote.terms.principalCents)} ·{' '}
              {describePayments(quote.terms)} · total {formatMoney(quote.totalCents)}
            </p>
          </li>
        ))}
      </ul>
    ) : null}
    <ol className="space-y-4 border-l-2 border-violet pl-5 text-sm">
      {events.toReversed().map((event, index) => (
        <li key={`${event.at}-${events.length - index}`}>
          <p className="font-semibold">{describeEvent(event)}</p>
          <p className="text-muted">{dayOf(event.at)}</p>
        </li>
      ))}
      <li>
        <p className="font-semibold">Acuerdo creado</p>
        <p className="text-muted">{dayOf(createdAt)}</p>
      </li>
    </ol>
  </Card>
);
