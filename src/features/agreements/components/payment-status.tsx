import { Notice } from '@/shared/ui/notice';
import type { Agreement } from '../domain/types';
import { PaymentPending } from './payment-pending';

interface PaymentStatusProps {
  agreement: Agreement;
  inDetail?: { isSecondary: boolean };
  isSecondary?: boolean;
}

export function PaymentStatus({ agreement, inDetail, isSecondary }: PaymentStatusProps) {
  const { feePaidWith, paymentPending } = agreement.progress;
  if (feePaidWith === 'waived') return <Notice tone="success">Continuaste sin cobro.</Notice>;
  if (feePaidWith !== null) return <Notice tone="success">Pago confirmado.</Notice>;
  // In the detail, the card of the next step is the one that says it.
  if (paymentPending)
    return inDetail ? null : <Notice>Estamos confirmando tu pago. No pagues de nuevo.</Notice>;
  return <PaymentPending agreement={agreement} isSecondary={Boolean(inDetail?.isSecondary || isSecondary)} />;
}
