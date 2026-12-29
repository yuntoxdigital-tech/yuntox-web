'use client';

import { Card } from '@/shared/ui/card';
import { feeTotalCents, isOwner } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { FeeBreakdown } from './fee-breakdown';
import { PaymentStatus } from './payment-status';

interface PaymentCardProps {
  agreement: Agreement;
  title?: string;
  /** In the detail, the card of the next step speaks for the payment: says whether it has a main button. */
  inDetail?: { isSecondary: boolean };
  /** Another step of the screen has the main button. */
  isSecondary?: boolean;
}

/** The cost is only for who pays it. */
export function PaymentCard({
  agreement,
  title = 'Pago del servicio',
  inDetail,
  isSecondary,
}: PaymentCardProps) {
  const hasFee = feeTotalCents(agreement) > 0;
  if (!hasFee) return null;
  if (!isOwner(agreement))
    return (
      <Card title={title}>
        <p className="text-sm text-muted">
          {agreement.progress.feePaidWith === null ? 'Lo completa' : 'Lo completó'} quien inició el acuerdo.
        </p>
      </Card>
    );
  return (
    <Card title={title} description="No incluye el préstamo, los intereses ni las cuotas.">
      <div className="space-y-5">
        <FeeBreakdown
          principalCents={agreement.quote.terms.principalCents}
          safeguards={agreement.safeguards}
          isFinal
        />
        <PaymentStatus
          agreement={agreement}
          {...(inDetail ? { inDetail } : {})}
          isSecondary={Boolean(isSecondary)}
        />
      </div>
    </Card>
  );
}
