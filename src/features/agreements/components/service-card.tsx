'use client';

import { isClosed, isOperational, isOwner } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { PaymentCard } from './payment-card';
import { ServiceCostCard } from './service-cost-card';

/** Only for who pays: the cost before the acceptance, and the payment once accepted. */
export function ServiceCard({ agreement, isSecondary }: { agreement: Agreement; isSecondary: boolean }) {
  if (!isOwner(agreement) || isOperational(agreement) || isClosed(agreement)) return null;
  return agreement.status === 'accepted' ? (
    <PaymentCard agreement={agreement} inDetail={{ isSecondary }} />
  ) : (
    <ServiceCostCard
      principalCents={agreement.quote.terms.principalCents}
      safeguards={agreement.safeguards}
    />
  );
}
