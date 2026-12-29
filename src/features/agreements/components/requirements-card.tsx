'use client';

import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { requirementsOf } from '../domain/requirements';
import type { Agreement } from '../domain/types';
import { RequirementsFooter } from './requirements-footer';

interface RequirementsCardProps {
  agreement: Agreement;
  title?: string;
  /** Another button of the screen leads the way. */
  isSecondary?: boolean;
}

export function RequirementsCard({
  agreement,
  isSecondary = false,
  title = 'Lo solicitado para formalizar',
}: RequirementsCardProps) {
  const requirements = requirementsOf(agreement);
  return (
    <Card title={title}>
      {requirements.length === 0 ? (
        <p className="text-sm text-muted">No se eligieron requisitos.</p>
      ) : (
        <ul className="divide-y divide-line">
          {requirements.map(({ id, label, status, isDone }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 wrap-anywhere">
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-muted">{status}</p>
              </div>
              {isDone ? <Badge tone="success">Listo</Badge> : null}
            </li>
          ))}
        </ul>
      )}
      <RequirementsFooter agreement={agreement} isSecondary={isSecondary} />
    </Card>
  );
}
