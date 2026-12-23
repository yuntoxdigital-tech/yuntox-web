'use client';

import { type Installment } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { Badge } from '@/shared/ui/badge';
import { isNextInstallmentOverdue } from '../domain/rules';
import type { Agreement } from '../domain/types';

export function InstallmentStatus({
  agreement,
  number,
}: {
  agreement: Agreement;
  number: Installment['number'];
}) {
  const { paidInstallments } = agreement.progress;
  if (number <= paidInstallments) return <Badge tone="success">Pagada</Badge>;
  if (number === paidInstallments + 1 && isNextInstallmentOverdue(agreement, businessDate()))
    return <Badge tone="danger">Vencida</Badge>;
  return <Badge>Pendiente</Badge>;
}
