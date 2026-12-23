'use client';

import { describeFrequency, describeLateFee, describeOrdinaryRate, displayName } from '@/shared/domain/loan';
import { formatDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { ConfirmDialog } from '@/shared/ui/dialog';
import type { AgreementTerms } from '../domain/types';

const describeTerms = ({ counterpartyName, quote }: AgreementTerms): Record<string, string> => ({
  Nombre: displayName(quote.terms),
  Contraparte: counterpartyName,
  Monto: formatMoney(quote.terms.principalCents),
  'Total a liquidar': formatMoney(quote.totalCents),
  Pagos: String(quote.installments.length),
  Frecuencia: describeFrequency(quote.terms),
  Inicio: formatDate(quote.terms.startDate),
  'Primer pago': formatDate(quote.terms.firstPaymentDate),
  'Interés ordinario': describeOrdinaryRate(quote),
  'Cargo por atraso': describeLateFee(quote.terms.lateFee),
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
            <dt className="font-bold">{label}</dt>
            <dd className="mt-1">
              <del className="text-muted">{before[label]}</del>{' '}
              <ins className="font-bold text-primary no-underline">{value}</ins>
            </dd>
          </div>
        ))}
      </dl>
    </ConfirmDialog>
  );
}
