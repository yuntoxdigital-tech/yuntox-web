'use client';

import { IS_DEMO } from '@/shared/config/env';
import { businessDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { canInviteAgain, isGuarantorGone } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { GuarantorReplaceForm } from './guarantor-replace-form';
import { useAgreementAction } from './use-agreement-action';

/** What the borrower can do while the guarantor has not delivered. */
export function GuarantorActions({ agreement }: { agreement: Agreement }) {
  const action = useAgreementAction(agreement);
  return (
    <>
      {canInviteAgain(agreement) ? (
        <Button
          variant="secondary"
          fullWidth
          isLoading={action.isRunning('resendGuarantorInvite')}
          onClick={() =>
            action.run(
              { type: 'resendGuarantorInvite' },
              { success: IS_DEMO ? 'Invitación renovada. No se envió nada.' : 'Invitación reenviada.' },
            )
          }
        >
          Reenviar invitación
        </Button>
      ) : null}
      {isGuarantorGone(agreement, businessDate()) ? (
        <GuarantorReplaceForm action={action} isFirst={!agreement.guarantorContact} />
      ) : null}
    </>
  );
}
