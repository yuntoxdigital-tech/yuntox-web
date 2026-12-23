'use client';

import { describeConditions, displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import type { AgreementTerms } from '../domain/types';

const describeTerms = ({ counterpartyName, quote }: AgreementTerms): Record<string, string> => ({
  Nombre: displayName(quote.terms),
  Contraparte: counterpartyName,
  Monto: formatMoney(quote.terms.principalCents),
  'Total a liquidar': formatMoney(quote.totalCents),
  ...Object.fromEntries(describeConditions(quote)),
});

interface ResendDialogProps {
  current: AgreementTerms;
  /** Null keeps the dialog closed. */
  proposed: AgreementTerms | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ResendDialog({ current, proposed, isPending, onClose, onConfirm }: ResendDialogProps) {
  const before = describeTerms(current);
  const changes = proposed
    ? Object.entries(describeTerms(proposed)).filter(([label, value]) => before[label] !== value)
    : [];
  return (
    <ConfirmDialog
      isOpen={proposed !== null}
      title="Revisa los cambios"
      confirmLabel="Reenviar propuesta"
      isPending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <p className="mb-4 text-sm leading-relaxed text-muted">
        {changes.length
          ? 'La contraparte recibirá una versión nueva. La anterior se conserva en el historial.'
          : 'No cambiaste ninguna condición. Se reenviará igual, como versión nueva.'}
      </p>
      <dl className="divide-y divide-line text-sm">
        {changes.map(([label, value]) => (
          <div key={label} className="py-3">
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-1">
              {before[label] ? <del className="mr-1.5 text-muted">{before[label]}</del> : null}
              <ins className="font-semibold text-primary no-underline">{value}</ins>
            </dd>
          </div>
        ))}
      </dl>
    </ConfirmDialog>
  );
}
