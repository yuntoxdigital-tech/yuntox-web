import { describeConditions, displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { Card } from '@/shared/ui/card';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

const describe = ({
  counterpartyName,
  quote,
  guarantorContact,
  pledge,
}: Agreement): Record<string, string> => ({
  Nombre: displayName(quote.terms),
  Contraparte: counterpartyName,
  Monto: formatMoney(quote.terms.principalCents),
  'Total a liquidar': formatMoney(quote.totalCents),
  ...Object.fromEntries(describeConditions(quote)),
  Aval: guarantorContact ? Object.values(guarantorContact).join(' · ') : 'Sin datos',
  Garantía: pledge ? `${pledge.description} · ${formatMoney(pledge.valueCents)}` : 'Sin datos',
});

/** Safeguards show only what enters and leaves, not two whole lists. */
function safeguardChanges(current: Agreement, proposed: Agreement): string[] {
  const listed = (verb: string, from: Agreement, other: Agreement) => {
    const labels = from.safeguards
      .filter((id) => !other.safeguards.includes(id))
      .map((id) => SAFEGUARDS[id].label);
    return labels.length ? [`${verb}: ${labels.join(', ')}`] : [];
  };
  return [...listed('Agregado', proposed, current), ...listed('Quitado', current, proposed)];
}

/** What the new version changes, before and after. */
export function ChangeList({ current, proposed }: { current: Agreement; proposed: Agreement }) {
  const before = describe(current);
  const changes = Object.entries(describe(proposed)).filter(([label, value]) => before[label] !== value);
  const safeguards = safeguardChanges(current, proposed);
  return (
    <Card
      title="Cambios"
      description={
        changes.length || safeguards.length
          ? 'La contraparte recibirá una versión nueva. La anterior se conserva en el historial, sin el WhatsApp ni el correo del aval.'
          : 'No cambiaste ninguna condición. Se reenviará igual, como versión nueva.'
      }
    >
      <dl className="divide-y divide-line text-sm">
        {safeguards.length ? (
          <div className="py-3 wrap-anywhere">
            <dt className="font-semibold">Respaldos</dt>
            {safeguards.map((line) => (
              <dd key={line} className="mt-1">
                {line}
              </dd>
            ))}
          </div>
        ) : null}
        {changes.map(([label, value]) => (
          <div key={label} className="py-3 wrap-anywhere">
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-1">
              <del className="mr-1.5 text-muted">{before[label]}</del>
              <ins className="font-semibold text-primary no-underline">{value}</ins>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
