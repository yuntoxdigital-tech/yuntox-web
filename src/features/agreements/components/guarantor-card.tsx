'use client';

import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import { Card } from '@/shared/ui/card';
import { DECLINE_REASONS } from '../domain/guarantor';
import { guarantorStatus } from '../domain/requirements';
import { canManageGuarantor, canOperate, isInvitationExpired, needsGuarantor } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { GuarantorActions } from './guarantor-actions';
import { GuarantorLink } from './guarantor-link';

/** The link only exists for who can share it, and only in the demo is it needed. */
function demoLink({ progress: { guarantor, invitation } }: Agreement, isUsable: boolean): string | null {
  if (!IS_DEMO || !isUsable || guarantor !== 'invited' || !invitation?.token) return null;
  return `${window.location.origin}${ROUTES.guarantorInvite(invitation.token)}`;
}

/** Where the guarantor stands, for the parties, and what the borrower can do about it. */
export function GuarantorCard({ agreement }: { agreement: Agreement }) {
  const { status, progress, guarantorContact } = agreement;
  if (!canOperate(agreement) || !needsGuarantor(agreement) || status !== 'accepted') return null;
  const reason = progress.guarantorResponse?.reason;
  const isExpired = isInvitationExpired(agreement, businessDate());
  const manages = canManageGuarantor(agreement);
  const link = demoLink(agreement, manages && !isExpired);

  return (
    <Card
      title={agreement.role === 'borrower' ? 'Tu aval' : 'Aval del prestatario'}
      {...(guarantorContact ? { description: guarantorContact.name } : {})}
    >
      <div className="space-y-4">
        <p className="font-semibold">{guarantorStatus(agreement)}</p>
        {reason ? (
          <p className="text-sm text-muted">
            Motivo: {DECLINE_REASONS[reason as keyof typeof DECLINE_REASONS]}
          </p>
        ) : null}
        {link ? <GuarantorLink link={link} /> : null}
        {manages ? <GuarantorActions agreement={agreement} /> : null}
      </div>
    </Card>
  );
}
