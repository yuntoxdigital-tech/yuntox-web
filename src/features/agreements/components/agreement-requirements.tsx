'use client';

import { Card } from '@/shared/ui/card';
import { requirementsOf } from '../domain/requirements';
import { acceptsEvidence, canOperate, isFinished, isSafeguardReady, requiredEvidence } from '../domain/rules';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { RequirementsFooter } from './requirements-footer';
import { SafeguardList } from './safeguard-list';
import { SafeguardStatus } from './safeguard-status';

const readyCount = (agreement: Agreement): { description?: string } => {
  const { length } = isFinished(agreement) ? [] : agreement.safeguards;
  const ready = agreement.safeguards.filter((id) => isSafeguardReady(agreement, id)).length;
  return length ? { description: `${ready} de ${length} listos` } : {};
};

interface AgreementRequirementsProps {
  agreement: Agreement;
  /** Another button of the screen leads the way. */
  isSecondary: boolean;
}

/** The one list of what was asked for: where each thing stands and where to deliver or read it. */
export function AgreementRequirements({ agreement, isSecondary }: AgreementRequirementsProps) {
  const { safeguards, progress } = agreement;
  // Only while documents can still be delivered, and afterwards to read them again.
  const isOpen =
    canOperate(agreement) &&
    requiredEvidence(agreement).length > 0 &&
    (acceptsEvidence(agreement) || Boolean(progress.files?.length));

  const status = (id: SafeguardId) => {
    const guarantor = id === 'guarantor' ? requirementsOf(agreement).find((item) => item.id === id) : null;
    return guarantor ? (
      <span className="text-muted">{guarantor.status}</span>
    ) : (
      <SafeguardStatus agreement={agreement} id={id} />
    );
  };

  return (
    <Card title="Este acuerdo requiere" {...readyCount(agreement)}>
      <SafeguardList safeguards={safeguards} renderStatus={status} />
      {isOpen ? <RequirementsFooter agreement={agreement} isSecondary={isSecondary} /> : null}
    </Card>
  );
}
