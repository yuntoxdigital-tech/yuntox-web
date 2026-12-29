'use client';

import { useRouter } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import { useSingleFlight } from '@/shared/ui/use-single-flight';
import { notifyError } from '@/shared/ui/notify-error';
import { toastAfterNavigation } from '@/shared/ui/toast-after-navigation';
import { useRespondToLink } from '../data/share-link-queries';
import type { ResponseCommand } from '../domain/lifecycle';
import type { Agreement } from '../domain/types';
import { AGREEMENT_MESSAGES } from './agreement-messages';
import { InvitedProposal } from './invited-proposal';
import { responseMessage } from './response-messages';

interface LinkResponseProps {
  token: string;
  proposal: Agreement;
}

/** Answering from a shared link, which makes this account the other party. */
export function LinkResponse({ token, proposal }: LinkResponseProps) {
  const router = useRouter();
  const respond = useRespondToLink(token, proposal);
  const once = useSingleFlight();

  const send = async (command: ResponseCommand) => {
    try {
      const answered = await respond.mutateAsync(command);
      toastAfterNavigation(...responseMessage(command, answered));
      router.replace(ROUTES.agreement(answered.folio));
    } catch (error) {
      notifyError(error, AGREEMENT_MESSAGES);
    }
  };

  return (
    <InvitedProposal
      agreement={proposal}
      isPending={respond.isPending || respond.isSuccess}
      onRespond={(command) => void once(command, () => send(command))}
    />
  );
}
