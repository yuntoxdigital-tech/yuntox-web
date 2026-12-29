'use client';

import { Contact, IdCard, Package, ReceiptText, type LucideIcon } from 'lucide-react';
import { useId, useRef } from 'react';
import { focusWhenFree } from '@/shared/ui/after-loading';
import { Badge, type BadgeTone } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { TextButton } from '@/shared/ui/text-button';
import {
  DOCUMENT_STATUS_LABELS,
  documentStatus,
  rejectionOf,
  type DocumentStatus,
} from '../domain/requirements';
import { canReviewDocuments, canSubmitDocuments } from '../domain/rules';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { DocumentReview } from './document-review';
import { FileDelivery } from './file-delivery';
import { FilePicker } from './file-picker';
import { ReferencesSection } from './references-section';
import { SavedDocument } from './saved-document';
import type { AgreementAction } from './use-agreement-action';

const TONES: Record<DocumentStatus, BadgeTone> = {
  pending: 'neutral',
  uploaded: 'info',
  rejected: 'danger',
};

export const DOCUMENT_ICONS: Partial<Record<SafeguardId, LucideIcon>> = {
  officialId: IdCard,
  proofOfAddress: ReceiptText,
  personalReferences: Contact,
  pledge: Package,
};

interface DocumentSlotProps {
  agreement: Agreement;
  safeguard: SafeguardId;
  action: AgreementAction;
  /** False until who delivers has authorized the use of identity data. */
  isAllowed: boolean;
  /** Takes the person to the box that authorizes it. */
  onAuthorize: () => void;
}

/** One thing that was asked for: what there is, and what this person can do with it. */
export function DocumentSlot(props: DocumentSlotProps) {
  const { agreement, safeguard, action, isAllowed, onAuthorize } = props;
  const { label, detail } = SAFEGUARDS[safeguard];
  const status = documentStatus(agreement, safeguard);
  const reason = rejectionOf(agreement.progress, safeguard);
  const saved = agreement.progress.files?.find((file) => file.safeguard === safeguard);
  const isReferences = safeguard === 'personalReferences';
  const canDeliver = canSubmitDocuments(agreement);
  const isUnderReview = status === 'uploaded' && canReviewDocuments(agreement);
  const icon = DOCUMENT_ICONS[safeguard];
  const lockedId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  // Sending, reviewing or cancelling replaces the control that had the focus.
  const focusTitle = () => focusWhenFree(() => title.current);

  const delivery = () => {
    if (canDeliver && isAllowed)
      return (
        <FileDelivery
          agreement={agreement}
          safeguard={safeguard}
          action={action}
          saved={saved}
          onCancelled={focusTitle}
        />
      );
    return (
      <>
        {saved ? <SavedDocument folio={agreement.folio} label={label} file={saved} /> : null}
        {canDeliver ? (
          <div className="space-y-2">
            <p id={lockedId} className="text-sm font-semibold">
              Para subir archivos, primero autoriza el uso de tus datos de identidad.
            </p>
            <TextButton aria-describedby={lockedId} onClick={onAuthorize}>
              Autorizar
            </TextButton>
            <FilePicker label={label} isDisabled onPick={() => undefined} />
          </div>
        ) : null}
      </>
    );
  };

  return (
    <Card
      title={label}
      titleRef={title}
      description={detail}
      {...(icon ? { icon } : {})}
      action={<Badge tone={TONES[status]}>{DOCUMENT_STATUS_LABELS[status]}</Badge>}
    >
      <div className="space-y-3">
        {reason ? (
          <Notice tone="warning" title="Motivo del rechazo">
            <span className="wrap-anywhere">{reason}</span>
          </Notice>
        ) : null}
        {isReferences ? (
          <ReferencesSection
            agreement={agreement}
            action={action}
            canDeliver={canDeliver}
            onSaved={focusTitle}
          />
        ) : (
          delivery()
        )}
        {isUnderReview ? (
          <DocumentReview
            safeguard={safeguard}
            label={label}
            action={action}
            fileId={saved?.id}
            onReviewed={focusTitle}
          />
        ) : null}
      </div>
    </Card>
  );
}
