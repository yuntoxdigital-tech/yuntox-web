import { describeConditions, describePayments, displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

type Version = Pick<Agreement, 'counterpartyName' | 'quote' | 'pledge' | 'version'> & {
  safeguards?: Agreement['safeguards'] | undefined;
  date: string;
};

export function VersionEntry({ version, date, quote, counterpartyName, safeguards, pledge }: Version) {
  const conditions = Object.fromEntries(describeConditions(quote));
  return (
    <li className="rounded-control bg-field p-[min(1rem,4vw)] text-sm">
      <p className="font-semibold">
        Versión {version} · {date}
      </p>
      <p className="mt-1 wrap-anywhere text-muted">
        {displayName(quote.terms)} · {counterpartyName} ·{' '}
        <span className="whitespace-nowrap">{formatMoney(quote.terms.principalCents)}</span> ·{' '}
        {describePayments(quote.terms)} · total{' '}
        <span className="whitespace-nowrap">{formatMoney(quote.totalCents)}</span>
      </p>
      <p className="mt-1 wrap-anywhere text-muted">Interés ordinario: {conditions['Interés ordinario']}</p>
      {/* Versions saved before safeguards were kept say nothing about them. */}
      {safeguards ? (
        <p className="mt-1 wrap-anywhere text-muted">
          Respaldos: {safeguards.map((id) => SAFEGUARDS[id].label).join(', ') || 'Ninguno'}
        </p>
      ) : null}
      {pledge ? (
        <p className="mt-1 wrap-anywhere text-muted">
          Garantía: {pledge.description} · {formatMoney(pledge.valueCents)}
        </p>
      ) : null}
    </li>
  );
}
