'use client';

import {
  Ban,
  CircleCheck,
  CircleDot,
  Clock,
  PencilLine,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { ROUTES } from '@/shared/config/routes';
import { businessDate } from '@/shared/lib/dates';
import { Card, type CardTone } from '@/shared/ui/card';
import { TextLink } from '@/shared/ui/text-link';
import { nounOf } from '../domain/noun';
import { canOperate, isAwaitingCorrection } from '../domain/rules';
import { resultOf, viewOf, type Stage } from '../domain/stage';
import { GuarantorNextStep } from './guarantor-next-step';
import { type NextStepCardProps, OwnerActions } from './owner-actions';

const STAGES: Record<Stage, [CardTone, LucideIcon]> = {
  created: ['accent', Clock],
  accepted: ['field', CircleCheck],
  formalized: ['field', ShieldCheck],
  active: ['field', CircleDot],
  late: ['accent', TriangleAlert],
  settled: ['field', CircleCheck],
  cancelled: ['plain', Ban],
};

export const NextStepCard = (props: NextStepCardProps) => {
  const { agreement } = props;
  const today = businessDate();
  const { stage, line, guidance, action } = viewOf(agreement, today);
  const { adjustmentComment } = agreement;
  const needsCorrection = isAwaitingCorrection(agreement);
  const [tone, icon] = needsCorrection ? (['accent', PencilLine] as const) : STAGES[stage];
  return (
    <Card title={line} description={guidance} tone={tone} icon={icon}>
      {needsCorrection && adjustmentComment ? (
        <p className="mb-4 rounded-control bg-white p-3 text-sm wrap-anywhere">«{adjustmentComment}»</p>
      ) : null}
      {canOperate(agreement) ? (
        <OwnerActions {...props} mainAction={action} />
      ) : (
        <GuarantorNextStep agreement={agreement} />
      )}
      {resultOf(agreement, today) ? (
        <p className="mt-3 text-center">
          <TextLink href={ROUTES.result(agreement.folio)}>Ver resultado de la {nounOf(agreement)}</TextLink>
        </p>
      ) : null}
    </Card>
  );
};
