'use client';

import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { requirementsOf } from '../domain/requirements';
import type { Agreement } from '../domain/types';
import type { AgreementAction } from './use-agreement-action';

export function RequirementsCard({ agreement, action }: { agreement: Agreement; action: AgreementAction }) {
  const requirements = requirementsOf(agreement);
  return (
    <Card
      title="1. Documentación y respaldos"
      description="Revisa cada punto con la otra persona y márcalo aquí. YUNTOX no guarda ningún archivo."
    >
      {requirements.length === 0 ? (
        <p className="text-sm text-muted">No se eligieron requisitos.</p>
      ) : (
        <ul className="divide-y divide-line">
          {requirements.map(({ id, label, status, isDone, next }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-muted">{status}</p>
              </div>
              {next ? (
                <Button
                  variant="secondary"
                  disabled={action.isPending}
                  onClick={() => action.run(next.command)}
                >
                  {next.label}
                </Button>
              ) : null}
              {isDone ? <Badge tone="success">Listo</Badge> : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
