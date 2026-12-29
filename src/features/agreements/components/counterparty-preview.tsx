'use client';

import { useRouter } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import { Notice } from '@/shared/ui/notice';
import type { ResponseCommand } from '../domain/lifecycle';
import { canAnswer, isSimulatedCounterparty } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { InvitedProposal } from './invited-proposal';
import { responseMessage } from './response-messages';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

/** Answering from one's own list. The demo also uses it to stand in for somebody without an account. */
export function CounterpartyPreview({ agreement }: { agreement: Agreement }) {
  const router = useRouter();
  const action = useAgreementAction(agreement);
  const { folio } = agreement;
  const isStandIn = isSimulatedCounterparty(agreement);
  if (!canAnswer(agreement) && !action.isBusy) return <UnavailableStep folio={folio} />;

  const respond = (command: ResponseCommand) => {
    const [success, tone] = isStandIn
      ? (['Respuesta registrada.', 'success'] as const)
      : responseMessage(command, agreement);
    action.run(command, { success, tone, onDone: () => router.replace(ROUTES.agreement(folio)) });
  };

  return (
    <>
      {isStandIn ? (
        <div className="mb-4">
          <Notice tone="warning" title="Ayuda de demostración">
            Estás simulando la respuesta de la otra persona desde tu propia cuenta. Para probarla de verdad,
            comparte la liga y ábrela con otra cuenta.
          </Notice>
        </div>
      ) : null}
      <InvitedProposal agreement={agreement} isPending={action.isBusy} onRespond={respond} />
    </>
  );
}
