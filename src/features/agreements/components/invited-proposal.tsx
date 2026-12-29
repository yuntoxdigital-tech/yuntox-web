'use client';

import { Users } from 'lucide-react';
import { useState } from 'react';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import type { ResponseCommand } from '../domain/lifecycle';
import { nounOf, titled } from '../domain/noun';
import type { Agreement } from '../domain/types';
import { AgreementSummary } from './agreement-summary';
import { FirstPaymentPastNotice } from './first-payment-past-notice';
import { ResponseActions } from './response-actions';

export interface InvitedProposalProps {
  agreement: Agreement;
  isPending: boolean;
  onRespond: (command: ResponseCommand) => void;
}

/** What who was invited reads and answers, from the link or from its own list. No costs are shown. */
export function InvitedProposal({ agreement, isPending, onRespond }: InvitedProposalProps) {
  const { status, version, initiatorName } = agreement;
  const noun = nounOf(agreement);
  // A newer version that arrives while reading has to be said out loud.
  const [firstVersion] = useState(version);
  const eyebrow = version > 1 ? `${titled(noun)} actualizada · V${version}` : `${titled(noun)} recibida`;
  const title = initiatorName
    ? `${initiatorName} te envió una ${noun} de préstamo`
    : `Te enviaron una ${noun} de préstamo`;
  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description="Revísala con calma. Puedes aceptarla, pedir ajustes o rechazarla."
      />
      <AgreementSummary
        agreement={agreement}
        hidesCost
        aside={
          <>
            <div className="flex items-start gap-3 rounded-card border border-primary bg-field p-4 text-sm font-semibold">
              <Users aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
              <p className="min-w-0">
                YUNTOX es exclusivo para préstamos entre personas que ya se conocen. Si no conoces a quien te
                envió esta {noun}, no la aceptes.
              </p>
            </div>
            {version === firstVersion ? null : (
              <Notice tone="warning">
                Las condiciones cambiaron. Esta es la versión {version}, la vigente.
              </Notice>
            )}
          </>
        }
        actions={
          <>
            <FirstPaymentPastNotice quote={agreement.quote} />
            {status === 'sent' ? (
              <ResponseActions agreement={agreement} isPending={isPending} onRespond={onRespond} />
            ) : (
              <Notice>
                Todavía no está lista para responder. Podrás hacerlo cuando quien la preparó la marque como
                enviada.
              </Notice>
            )}
          </>
        }
      />
    </>
  );
}
