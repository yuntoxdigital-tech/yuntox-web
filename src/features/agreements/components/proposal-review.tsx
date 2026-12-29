'use client';

import { PencilLine, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';
import { nounOf } from '../domain/noun';
import { isOwner } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { AgreementSummary } from './agreement-summary';
import { ShareDialog } from './share-dialog';
import { StepProgress } from './step-progress';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

export function ProposalReview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const [isSharing, setIsSharing] = useState(false);
  const { folio, status, events } = agreement;
  const isReviewable = status === 'draft' && isOwner(agreement);
  // The review does not open before step 2.
  const skippedProtection = isReviewable && !events.some(({ type }) => type === 'chooseSafeguards');
  useEffect(() => {
    if (skippedProtection) router.replace(ROUTES.protection(folio));
  }, [skippedProtection, router, folio]);

  if (skippedProtection) return null;
  if (!isReviewable && !action.isBusy) return <UnavailableStep folio={folio} />;

  const noun = nounOf(agreement);
  return (
    <>
      <StepProgress step="Revisión general" />
      <PageHeader
        title={noun === 'solicitud' ? 'Revisa tu solicitud' : 'Vista preliminar de la propuesta'}
        description="Revisa el resumen de tu acuerdo antes de enviar."
      />
      <AgreementSummary
        agreement={agreement}
        actions={
          <>
            <Button icon={Send} fullWidth onClick={() => setIsSharing(true)}>
              Compartir {noun}
            </Button>
            <ButtonLink href={ROUTES.edit(folio)} variant="ghost" icon={PencilLine} fullWidth>
              Modificar datos del acuerdo
            </ButtonLink>
          </>
        }
      />
      <ShareDialog
        agreement={agreement}
        action={action}
        isOpen={isSharing}
        onClose={() => setIsSharing(false)}
        onShared={() => router.push(ROUTES.agreement(folio))}
      />
    </>
  );
}
