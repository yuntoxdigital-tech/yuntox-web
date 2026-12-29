'use client';

import { useEffect } from 'react';
import { sweepMyDocuments } from '@/features/agreements/data/forget-documents';
import { DocumentsPanel } from '@/features/agreements/components/documents-panel';
import { UnavailableStep } from '@/features/agreements/components/unavailable-step';
import { useAgreementAction } from '@/features/agreements/components/use-agreement-action';
import {
  acceptsEvidence,
  canOperate,
  canSubmitDocuments,
  requiredEvidence,
} from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { ConfirmData } from './confirm-data';
import { DocumentsConsent } from './documents-consent';
import { useIdentityConsent } from '../../_components/use-identity-consent';

/** Who delivers confirms their data and authorizes its use before the files. */
export function DocumentsStep({ agreement, phone }: { agreement: Agreement; phone: string }) {
  const { grantedOn } = useIdentityConsent();
  const action = useAgreementAction(agreement);
  const isConfirmed = agreement.events.some(({ type }) => type === 'confirmData');
  useEffect(sweepMyDocuments, []);
  const hasSomething = agreement.progress.submittedEvidence.length > 0;
  const hasFiles = Boolean(agreement.progress.files?.length);
  const isOpen = acceptsEvidence(agreement) || hasFiles;
  if (!canOperate(agreement) || requiredEvidence(agreement).length === 0 || !isOpen)
    return <UnavailableStep folio={agreement.folio} />;
  // Only who borrows delivers data of their own.
  const confirms = canSubmitDocuments(agreement) && agreement.role === 'borrower';
  if (confirms && !isConfirmed && !hasSomething)
    return (
      <ConfirmData
        phone={phone}
        name={agreement.responderName}
        isPending={action.isPending}
        onConfirm={() => action.run({ type: 'confirmData' }, { success: 'Datos confirmados.' })}
      />
    );
  return (
    <DocumentsPanel
      agreement={agreement}
      isAllowed={grantedOn !== null}
      consent={<DocumentsConsent />}
      onAuthorize={() => document.querySelector<HTMLInputElement>('input[name="identityConsent"]')?.focus()}
    />
  );
}
