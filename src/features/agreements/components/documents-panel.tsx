'use client';

import { IdCard } from 'lucide-react';
import type { ReactNode } from 'react';
import { displayName } from '@/shared/domain/loan';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { PageHeader } from '@/shared/ui/page-header';
import {
  acceptsEvidence,
  canReviewDocuments,
  canSubmitDocuments,
  isClosed,
  isDelivered,
  isDocumentsComplete,
  isDossierComplete,
  isVerifiedWhenSigning,
  requiredEvidence,
} from '../domain/rules';
import { SAFEGUARDS } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { DocumentSlot } from './document-slot';
import { DocumentsExit } from './documents-exit';
import { DocumentsPreamble } from './documents-preamble';
import { useAgreementAction } from './use-agreement-action';

interface DocumentsPanelProps {
  agreement: Agreement;
  isAllowed: boolean;
  /** Asked of who delivers, before the files. */
  consent?: ReactNode;
  onAuthorize: () => void;
}

export function DocumentsPanel(props: DocumentsPanelProps) {
  const { agreement, isAllowed, consent, onAuthorize } = props;
  const action = useAgreementAction(agreement);
  const { folio, quote, safeguards } = agreement;
  const delivers = canSubmitDocuments(agreement);
  const asked = requiredEvidence(agreement);
  const isWaiting =
    !delivers &&
    canReviewDocuments(agreement) &&
    acceptsEvidence(agreement) &&
    !asked.some((id) => isDelivered(agreement, id));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        eyebrow={`Folio ${folio}`}
        title={delivers ? 'Sube tus documentos' : 'Documentos del acuerdo'}
        description={displayName(quote.terms)}
      />
      <div className="space-y-4">
        <DocumentsPreamble agreement={agreement} isAllowed={isAllowed} consent={consent} />
        {isWaiting ? <Notice>Falta que la otra persona suba sus documentos.</Notice> : null}
        {safeguards.includes('officialId') && isVerifiedWhenSigning(agreement, 'officialId') ? (
          <Card
            title={SAFEGUARDS.officialId.label}
            icon={IdCard}
            action={<Badge tone="primary">Se verifica con DIGID al firmar</Badge>}
          />
        ) : null}
        {asked.map((safeguard) => (
          <DocumentSlot
            key={safeguard}
            agreement={agreement}
            safeguard={safeguard}
            action={action}
            isAllowed={isAllowed}
            onAuthorize={onAuthorize}
          />
        ))}
        {isDossierComplete(agreement) && !isClosed(agreement) ? (
          <Notice tone="success" title="Documentación completa" />
        ) : null}
        <p className="text-sm text-muted">Solo tú y la otra parte del acuerdo pueden ver estos documentos.</p>
        <DocumentsExit folio={folio} delivers={delivers} isComplete={isDocumentsComplete(agreement)} />
      </div>
    </div>
  );
}
