'use client';

import { businessDate } from '@/shared/lib/dates';
import { Card } from '@/shared/ui/card';
import { STATUS_COPY } from '../domain/labels';
import { canOperate, currentStatus } from '../domain/rules';
import { type NextStepCardProps, OwnerActions } from './owner-actions';

export const NextStepCard = ({ agreement, onReuseTerms }: NextStepCardProps) => {
  const { summary, guidance } = STATUS_COPY[currentStatus(agreement, businessDate())];
  return (
    <Card title={summary} description={guidance}>
      {canOperate(agreement) ? (
        <OwnerActions agreement={agreement} onReuseTerms={onReuseTerms} />
      ) : (
        <p className="text-sm text-muted">
          Participas como aval: puedes consultar el acuerdo, no modificarlo.
        </p>
      )}
    </Card>
  );
};
