'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import { protectionMemory } from '../data/protection-memory';
import { toProtectionDraft } from '../domain/protection-draft';
import { canEditSafeguards } from '../domain/rules';
import type { Agreement } from '../domain/types';
import { OutdatedEditNotice } from './outdated-edit-notice';
import { ProtectionForm } from './protection-form';
import { protectionTitle } from './protection-title';
import { StepProgress } from './step-progress';
import { UnavailableStep } from './unavailable-step';
import { useAgreementAction } from './use-agreement-action';

export function OpenedPicker({ agreement, onRestart }: { agreement: Agreement; onRestart: () => void }) {
  const router = useRouter();
  // Saved over the version it was opened with: a newer one makes it fail instead of being overwritten.
  const [original] = useState(agreement);
  const action = useAgreementAction(original);
  const [kept] = useState(() => protectionMemory.read(original));
  const [recovered, setRecovered] = useState(false);
  if (!canEditSafeguards(original)) return <UnavailableStep folio={original.folio} />;

  const isOutdated = agreement.updatedAt !== original.updatedAt && !action.isBusy;
  const usesDraft = kept && (recovered || !kept.isConflict);
  const principal = formatMoney(original.quote.terms.principalCents);
  return (
    <>
      <StepProgress step="Protección" />
      <PageHeader
        title={protectionTitle(original.role)}
        description={`Elige los respaldos y la validez jurídica para tu acuerdo de ${principal} MXN.`}
      />
      {isOutdated ? <OutdatedEditNotice onRestart={onRestart} /> : null}
      {kept?.isConflict && !recovered ? (
        <div className="mb-6 space-y-3">
          <Notice tone="warning">Los respaldos guardados cambiaron. Te mostramos los guardados.</Notice>
          <Button
            variant="secondary"
            onClick={() => {
              protectionMemory.save(original, kept.draft);
              setRecovered(true);
            }}
          >
            Recuperar lo que habías marcado
          </Button>
        </div>
      ) : null}
      <ProtectionForm
        key={recovered ? 'recovered' : 'opened'}
        agreement={original}
        initial={usesDraft ? kept.draft : toProtectionDraft(original)}
        onChange={(draft) => protectionMemory.save(original, draft)}
        submitLabel="Continuar al paso 3"
        isPending={action.isPending}
        onSubmit={(protection) =>
          action.run(
            { type: 'chooseSafeguards', ...protection },
            {
              onDone: () => {
                protectionMemory.forget(original);
                router.push(ROUTES.review(original.folio));
              },
            },
          )
        }
        back={
          <ButtonLink href={ROUTES.edit(original.folio)} variant="ghost" fullWidth>
            Regresar
          </ButtonLink>
        }
      />
    </>
  );
}
