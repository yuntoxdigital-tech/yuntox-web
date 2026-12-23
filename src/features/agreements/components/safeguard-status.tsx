'use client';

import { Badge } from '@/shared/ui/badge';
import { isSafeguardReady } from '../domain/rules';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

export function SafeguardStatus({ agreement, id }: { agreement: Agreement; id: SafeguardId }) {
  if (isSafeguardReady(agreement, id)) return <Badge tone="success">Listo</Badge>;
  return <Badge>{agreement.progress.submittedEvidence.includes(id) ? 'En revisión' : 'Pendiente'}</Badge>;
}
