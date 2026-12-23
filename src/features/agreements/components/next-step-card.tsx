'use client';

import { FilePlus, Pencil, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { Button, ButtonLink } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/dialog';
import { STATUS_COPY } from '../domain/labels';
import { canCancel, canEditTerms, canOperate, isClosed } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { ShareDialog } from './share-dialog';
import { useAgreementAction } from './use-agreement-action';

type OpenDialog = 'share' | 'cancel' | null;

interface NextStepCardProps {
  agreement: Agreement;
  /** Starts a new proposal with the same conditions. */
  onReuseTerms: () => void;
}

function OwnerActions({ agreement, onReuseTerms }: NextStepCardProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const action = useAgreementAction(agreement);
  const { folio, status } = agreement;
  const close = () => setOpenDialog(null);

  return (
    <div className="space-y-3">
      {status === 'draft' ? (
        <ButtonLink href={ROUTES.review(folio)} fullWidth>
          Revisar y compartir
        </ButtonLink>
      ) : null}
      {/* The steps are simulated until payment and signature providers are connected. */}
      {IS_DEMO && status === 'accepted' ? (
        <ButtonLink href={ROUTES.formalize(folio)} variant="accent" icon={ShieldCheck} fullWidth>
          Continuar a formalización
        </ButtonLink>
      ) : null}
      {canEditTerms(agreement) ? (
        <ButtonLink href={ROUTES.edit(folio)} variant="secondary" icon={Pencil} fullWidth>
          Modificar condiciones
        </ButtonLink>
      ) : null}
      {status === 'sent' ? (
        <Button variant="secondary" fullWidth onClick={() => setOpenDialog('share')}>
          Compartir de nuevo
        </Button>
      ) : null}
      {isClosed(agreement) ? (
        <Button variant="secondary" icon={FilePlus} fullWidth onClick={onReuseTerms}>
          Crear propuesta con estos datos
        </Button>
      ) : null}
      {canCancel(agreement) ? (
        <Button variant="danger" fullWidth onClick={() => setOpenDialog('cancel')}>
          Cancelar acuerdo
        </Button>
      ) : null}
      <ShareDialog agreement={agreement} isOpen={openDialog === 'share'} onClose={close} onShared={close} />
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
          La propuesta dejará de estar disponible y no se puede reactivar. El registro se conserva para
          consulta y no se genera ningún cobro.
        </p>
      </ConfirmDialog>
    </div>
  );
}

export const NextStepCard = ({ agreement, onReuseTerms }: NextStepCardProps) => {
  const { summary, guidance } = STATUS_COPY[agreement.status];
  return (
    <Card title={summary} description={guidance}>
      {canOperate(agreement) ? (
        <OwnerActions agreement={agreement} onReuseTerms={onReuseTerms} />
      ) : (
        <p className="text-sm text-muted">
          Participas como aval: puedes consultar el acuerdo, no modificarlo.
        </p>
      )}
    </Card>
  );
};
