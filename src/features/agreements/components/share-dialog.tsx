'use client';

import { Send } from 'lucide-react';
import { IS_DEMO } from '@/shared/config/env';
import { displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Notice } from '@/shared/ui/notice';
import type { Agreement } from '../domain/types';
import { CopyMessageButton } from './copy-message-button';
import type { AgreementAction } from './use-agreement-action';

function invitationText({ role, counterpartyName, quote }: Agreement): string {
  const amount = `${formatMoney(quote.terms.principalCents)} MXN`;
  const purpose = displayName(quote.terms);
  const opening =
    role === 'borrower'
      ? `Quisiera solicitarte un préstamo de ${amount} (${purpose}).`
      : `Te comparto la propuesta "${purpose}" por ${amount}.`;
  return `¡Hola, ${counterpartyName}! ${opening} Revisa las condiciones y dime si necesitas algún ajuste.`;
}

interface ShareDialogProps {
  agreement: Agreement;
  action: AgreementAction;
  isOpen: boolean;
  onClose: () => void;
  onShared: () => void;
}

export function ShareDialog({ agreement, action, isOpen, onClose, onShared }: ShareDialogProps) {
  const share = () => {
    if (agreement.status !== 'draft') return onShared();
    action.run(
      { type: 'send' },
      { success: IS_DEMO ? 'Propuesta marcada como enviada.' : 'Propuesta enviada.', onDone: onShared },
    );
  };

  return (
    <Dialog
      isOpen={isOpen}
      title="Comparte tu propuesta"
      onClose={onClose}
      footer={
        <>
          {IS_DEMO ? <CopyMessageButton message={invitationText(agreement)} /> : null}
          <Button icon={Send} isLoading={action.isBusy} onClick={share}>
            {IS_DEMO ? 'Marcar como enviada' : 'Enviar propuesta'}
          </Button>
        </>
      }
    >
      <p className="mb-2 text-sm font-semibold text-muted">Mensaje para {agreement.counterpartyName}</p>
      <p className="mb-4 rounded-control bg-success-soft p-4 text-sm leading-relaxed break-words whitespace-pre-line">
        {invitationText(agreement)}
      </p>
      {IS_DEMO ? (
        <Notice>
          YUNTOX todavía no envía mensajes. Copia este, envíalo por el medio que prefieras y márcalo como
          enviado.
        </Notice>
      ) : null}
    </Dialog>
  );
}
