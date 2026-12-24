'use client';

import { Copy, Send } from 'lucide-react';
import { notify } from '@/shared/ui/notify';
import { IS_DEMO, SITE_URL } from '@/shared/config/env';
import { displayName } from '@/shared/domain/loan';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Notice } from '@/shared/ui/notice';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

/** Not a working page: the public invitation needs a token issued by the API. */
const demoLink = (folio: string): string => `${SITE_URL}/i/demo-${folio}`;

function invitationText({ role, counterpartyName, quote, folio }: Agreement): string {
  const amount = `${formatMoney(quote.terms.principalCents)} MXN`;
  const purpose = displayName(quote.terms);
  const opening =
    role === 'borrower'
      ? `Quisiera solicitarte un préstamo de ${amount} (${purpose}).`
      : `Te comparto la propuesta "${purpose}" por ${amount}.`;
  return `¡Hola, ${counterpartyName}! ${opening} Revisa las condiciones y dime si necesitas algún ajuste.${IS_DEMO ? `\n\n${demoLink(folio)}` : ''}`;
}

interface ShareDialogProps {
  agreement: Agreement;
  action: AgreementAction;
  isOpen: boolean;
  onClose: () => void;
  onShared: () => void;
}

export function ShareDialog({ agreement, action, isOpen, onClose, onShared }: ShareDialogProps) {
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(demoLink(agreement.folio));
      notify('success', 'Enlace de demostración copiado.');
    } catch {
      notify('error', 'El navegador no permitió copiar el enlace.');
    }
  };
  const share = () => {
    if (agreement.status !== 'draft') return onShared();
    action.run(
      { type: 'send' },
      { success: IS_DEMO ? 'Propuesta compartida (demostración).' : 'Propuesta enviada.', onDone: onShared },
    );
  };

  return (
    <Dialog
      isOpen={isOpen}
      title="Comparte tu propuesta"
      onClose={onClose}
      footer={
        <>
          {IS_DEMO ? (
            <Button variant="secondary" icon={Copy} onClick={() => void copyLink()}>
              Copiar enlace
            </Button>
          ) : null}
          <Button icon={Send} isLoading={action.isBusy} onClick={share}>
            {IS_DEMO ? 'Simular envío por WhatsApp' : 'Enviar propuesta'}
          </Button>
        </>
      }
    >
      <p className="mb-2 text-sm font-semibold text-muted">Mensaje para {agreement.counterpartyName}</p>
      <p className="mb-4 rounded-control bg-success-soft p-4 text-sm leading-relaxed break-words whitespace-pre-line">
        {invitationText(agreement)}
      </p>
      {IS_DEMO ? (
        <Notice>El enlace es ficticio: no se envía ningún mensaje ni se realiza ningún cobro.</Notice>
      ) : null}
    </Dialog>
  );
}
