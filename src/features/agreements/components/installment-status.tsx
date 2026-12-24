'use client';

import { type Installment } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { Badge } from '@/shared/ui/badge';
import { isInstallmentOverdue } from '../domain/rules';
import type { Agreement } from '../domain/types';

export function InstallmentStatus({
  agreement,
  installment,
}: {
  agreement: Agreement;
  installment: Installment;
}) {
  if (installment.number <= agreement.progress.paidInstallments) return <Badge tone="success">Pagada</Badge>;
  if (isInstallmentOverdue(agreement, installment, businessDate()))
    return <Badge tone="danger">Vencida</Badge>;
  return <Badge>Pendiente</Badge>;
}
