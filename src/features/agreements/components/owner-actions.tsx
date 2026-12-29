'use client';

import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { TextButton } from '@/shared/ui/text-button';
import { resendMemory } from '../data/resend-memory';
import { nounOf } from '../domain/noun';
import { canCancel, canEditTerms, canShare, formalizationPendingOn } from '../domain/rules';
import type { StageAction } from '../domain/stage';
import type { Agreement } from '../domain/types';
import { DisbursementStep } from './disbursement-step';
import { FormalizationStep } from './formalization-step';
import { NewProposalActions, type NewProposalProps } from './new-proposal-actions';
import { ResendPendingNotice } from './resend-pending-notice';
import { ShareDialog } from './share-dialog';
import { useAgreementAction } from './use-agreement-action';

type OpenDialog = 'share' | 'cancel' | null;

export interface NextStepCardProps extends NewProposalProps {
  agreement: Agreement;
}

export function OwnerActions({
  agreement,
  mainAction,
  ...proposal
}: NextStepCardProps & { mainAction: StageAction }) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const action = useAgreementAction(agreement);
  const { folio } = agreement;
  const close = () => setOpenDialog(null);
  const isShareable = canShare(agreement);

  return (
    <div className="space-y-3">
      <ResendPendingNotice agreement={agreement} />
      {mainAction === 'respond' ? (
        <ButtonLink href={ROUTES.counterparty(folio)} fullWidth>
          Revisar y responder
        </ButtonLink>
      ) : null}
      {mainAction === 'review' ? (
        <ButtonLink href={ROUTES.review(folio)} fullWidth>
          Revisar y compartir
        </ButtonLink>
      ) : null}
      {mainAction === 'formalize' || formalizationPendingOn(agreement) ? (
        <FormalizationStep agreement={agreement} />
      ) : null}
      {mainAction === 'confirmDisbursement' ? (
        <DisbursementStep agreement={agreement} action={action} />
      ) : null}
      {canEditTerms(agreement) ? (
        <ButtonLink
          href={ROUTES.edit(folio)}
          variant={mainAction === 'modify' ? 'primary' : 'secondary'}
          icon={Pencil}
          fullWidth
        >
          Modificar acuerdo
        </ButtonLink>
      ) : null}
      {mainAction === 'share' && isShareable ? (
        <Button variant="secondary" fullWidth onClick={() => setOpenDialog('share')}>
          Reenviar acuerdo
        </Button>
      ) : null}
      {mainAction === 'newProposal' ? <NewProposalActions {...proposal} /> : null}
      {canCancel(agreement) ? (
        <p className="text-center">
          <TextButton isDestructive onClick={() => setOpenDialog('cancel')}>
            Cancelar acuerdo
          </TextButton>
        </p>
      ) : null}
      <ShareDialog
        agreement={agreement}
        action={action}
        isOpen={openDialog === 'share'}
        onClose={close}
        onShared={() => {
          resendMemory.forget(agreement);
          close();
        }}
      />
      <ConfirmDialog
        isOpen={openDialog === 'cancel'}
        title="¿Cancelar este acuerdo?"
        confirmLabel="Sí, cancelar"
        isDestructive
        isPending={action.isPending}
        onClose={close}
        onConfirm={() => action.run({ type: 'cancel' }, { success: 'Acuerdo cancelado.', onDone: close })}
      >
        <p className="text-sm leading-relaxed text-muted">
          La {nounOf(agreement)} dejará de estar disponible y no se puede reactivar. El registro se conserva
          para consulta y no se genera ningún cobro.
        </p>
      </ConfirmDialog>
    </div>
  );
}
