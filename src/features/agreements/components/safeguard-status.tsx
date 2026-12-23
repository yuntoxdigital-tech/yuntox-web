'use client';

import { Badge } from '@/shared/ui/badge';
import { isOperational } from '../domain/rules';
import { type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

export function SafeguardStatus({ agreement, id }: { agreement: Agreement; id: SafeguardId }) {
  const { verifiedEvidence, submittedEvidence, guarantor } = agreement.progress;
  const isDone =
    verifiedEvidence.includes(id) ||
    (id === 'guarantor' && guarantor === 'confirmed') ||
    ((id === 'loanContract' || id === 'promissoryNote') && isOperational(agreement));
  if (isDone) return <Badge tone="success">Listo</Badge>;
  return <Badge>{submittedEvidence.includes(id) ? 'En revisión' : 'Pendiente'}</Badge>;
}
