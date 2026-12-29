'use client';

import { Send } from 'lucide-react';
import { IS_DEMO } from '@/shared/config/env';
import { businessDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useShareLink } from '../data/share-link-queries';
import { nounOf, titled } from '../domain/noun';
import { isFirstPaymentPast } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { ShareBody } from './share-body';
import { useSharer } from './sharer-context';
import type { AgreementAction } from './use-agreement-action';

interface ShareDialogProps {
  agreement: Agreement;
  action: AgreementAction;
  isOpen: boolean;
  onClose: () => void;
  onShared: () => void;
  notice?: string;
}

export function ShareDialog({ agreement, action, isOpen, onClose, onShared, notice }: ShareDialogProps) {
  const noun = nounOf(agreement);
  const share = () => {
    if (agreement.status !== 'draft') return onShared();
    action.run(
      { type: 'send' },
      { success: `${titled(noun)} ${IS_DEMO ? 'marcada como enviada' : 'enviada'}.`, onDone: onShared },
    );
  };

  // Also reached from a draft or a proposal saved earlier, whose date passed meanwhile.
  const isLate = isFirstPaymentPast(agreement.quote, businessDate());
  const sharer = useSharer();
  const link = useShareLink(agreement, isOpen && sharer.isReady && !isLate, sharer.name);
  // The demo sends nothing by itself: without a link there is nothing to have sent.
  const canSend = sharer.isReady && !isLate && (!IS_DEMO || link.data !== undefined);

  return (
    <Dialog isOpen={isOpen} title={`Comparte tu ${noun}`} onClose={onClose}>
      {notice ? <p className="mb-4 font-semibold">{notice}</p> : null}
      <ShareBody agreement={agreement} isLate={isLate} sharer={sharer} link={link} />
      {/* After the channels, and scrolling with them: a fixed footer would take the room they need. */}
      {/* With the API an already sent one has nothing left to mark: sharing the link is all there is. */}
      {sharer.isReady && (IS_DEMO || agreement.status === 'draft') ? (
        <div className="mt-4 flex justify-end">
          <Button
            variant={IS_DEMO ? 'secondary' : 'primary'}
            icon={Send}
            disabled={!canSend}
            isLoading={action.isBusy}
            onClick={share}
          >
            {IS_DEMO ? 'Marcar como enviada' : `Enviar ${noun}`}
          </Button>
        </div>
      ) : null}
    </Dialog>
  );
}
