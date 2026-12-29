'use client';

import { GuarantorDecision } from '@/features/agreements/components/guarantor-decision';
import { useInvitationSummary } from '@/features/agreements/data/guarantor-invitation-queries';
import { QueryState } from '@/shared/ui/query-state';
import { AcceptedInvitation } from './accepted-invitation';

/** The phone is confirmed: first the decision, then the account. */
export function VerifiedInvitation({ token, account }: { token: string; account: string | null }) {
  const summary = useInvitationSummary(token);
  return (
    <QueryState query={summary}>
      {(agreement) =>
        agreement.progress.guarantor === 'invited' ? (
          <GuarantorDecision token={token} agreement={agreement} />
        ) : (
          <AcceptedInvitation token={token} account={account} agreement={agreement} />
        )
      }
    </QueryState>
  );
}
