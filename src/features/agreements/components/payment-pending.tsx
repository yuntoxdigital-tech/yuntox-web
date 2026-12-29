'use client';

import { IS_DEMO } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';
import { formatDate } from '@/shared/lib/dates';
import { ButtonLink } from '@/shared/ui/button-link';
import { QueryState } from '@/shared/ui/query-state';
import { usePaymentLink } from '../data/payment-queries';
import { paymentDueOn } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { FORMALIZATION_PENDING, noEmailInDemo } from './formalization-texts';
import { ResendEmail } from './resend-email';

/** How who started the agreement pays: from here or from the email. */
export function PaymentPending({ agreement, isSecondary }: { agreement: Agreement; isSecondary: boolean }) {
  const link = usePaymentLink(agreement.folio);
  const due = paymentDueOn(agreement);
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">
        {FORMALIZATION_PENDING}.{due ? ` Tienes hasta el ${formatDate(due)}.` : ''}
      </p>
      {IS_DEMO ? <p className="text-sm text-muted">{noEmailInDemo('paga desde aquí')}</p> : null}
      <QueryState query={link}>
        {({ token, resendAvailableAt }) => (
          <div className="space-y-3">
            <ButtonLink href={ROUTES.pay(token)} variant={isSecondary ? 'secondary' : 'primary'} fullWidth>
              Ir a pagar
            </ButtonLink>
            <ResendEmail folio={agreement.folio} availableAt={resendAvailableAt} />
          </div>
        )}
      </QueryState>
    </div>
  );
}
