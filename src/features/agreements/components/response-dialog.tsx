'use client';

import { useState } from 'react';
import { displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { TextButton } from '@/shared/ui/text-button';
import { controlClass } from '@/shared/ui/field-styles';
import { MAX_COMMENT_LENGTH, type ResponseCommand } from '../domain/lifecycle';
import type { Agreement } from '../domain/types';
import { useSharer } from './sharer-context';

export type Decision = ResponseCommand['type'];

interface ResponseDialogProps {
  agreement: Agreement;
  decision: Decision | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (decision: Decision, comment: string) => void;
}

/** One confirmation per answer. Accepting first asks for the email and the age, when they are missing. */
export function ResponseDialog({ agreement, decision, isPending, onClose, onConfirm }: ResponseDialogProps) {
  const [comment, setComment] = useState('');
  const sharer = useSharer();
  const { version, quote, isInitiator } = agreement;
  // The text says "propuesta" also when what was received is a request.
  const titles: Record<Decision, [title: string, confirm: string]> = {
    accept: ['¿Aceptar la propuesta?', 'Sí, acepto la propuesta'],
    requestAdjustments: ['¿Solicitar ajustes?', 'Sí, solicitar ajustes'],
    decline: ['¿Rechazar la propuesta?', 'Sí, rechazar'],
  };
  const [title, confirmLabel] = titles[decision ?? 'accept'];

  if (decision === 'accept' && !isInitiator && !sharer.isReady)
    return (
      <Dialog isOpen title={title} onClose={onClose}>
        {sharer.form}
        <p className="mt-2 text-center">
          <TextButton onClick={onClose}>Volver</TextButton>
        </p>
      </Dialog>
    );
  return (
    <ConfirmDialog
      isOpen={decision !== null}
      title={title}
      confirmLabel={confirmLabel}
      isPending={isPending}
      onClose={onClose}
      onConfirm={() => decision && onConfirm(decision, comment)}
    >
      <div className="space-y-4 text-sm leading-relaxed">
        {decision === 'accept' ? (
          <p>
            Aceptas la versión {version} de «{displayName(quote.terms)}» por{' '}
            {formatMoney(quote.terms.principalCents)} MXN.
          </p>
        ) : null}
        {decision === 'requestAdjustments' ? (
          <Field label="¿Qué quieres cambiar? (opcional)" hint={`Hasta ${MAX_COMMENT_LENGTH} caracteres.`}>
            {(control) => (
              <textarea
                {...control}
                rows={4}
                maxLength={MAX_COMMENT_LENGTH}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className={controlClass(false)}
              />
            )}
          </Field>
        ) : null}
        {decision === 'decline' ? (
          <p>
            El proceso quedará cancelado y no se generarán registros negativos para ninguna de las partes.
          </p>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
