'use client';

import { useEffect, useRef } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { Badge } from '@/shared/ui/badge';
import { focusWhenFree } from '@/shared/ui/after-loading';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { Card } from '@/shared/ui/card';
import { Notice } from '@/shared/ui/notice';
import { useLeaveGuard } from '@/shared/ui/use-leave-guard';
import type { Agreement } from '../domain/types';
import { DOCUMENT_STATUS_LABELS } from '../domain/requirements';
import { DOCUMENT_ICONS } from './document-slot';
import { FileInputButton } from './file-input-button';
import { FilePicker } from './file-picker';
import { SavedDocument } from './saved-document';
import { UploadStatus } from './upload-status';
import { useAgreementAction } from './use-agreement-action';
import { useUpload } from './use-upload';

const LABEL = 'Comprobante de domicilio';

/** Only the proof of address. The identification is captured once, by the signing provider. */
export function GuarantorProof({
  agreement,
  signer,
  isArriving,
}: {
  agreement: Agreement;
  signer: { name: string; email: string };
  /** The form that had the focus is gone. */
  isArriving: boolean;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isArriving) focusWhenFree(() => title.current);
  }, [isArriving]);
  const action = useAgreementAction(agreement);
  const { upload, start, cancel } = useUpload(agreement, 'proofOfAddress', action, signer);
  const { folio, progress } = agreement;
  const saved = progress.guarantorProof;
  const isSending = upload.phase === 'sending';
  useLeaveGuard(isSending, 'El archivo se está subiendo. Si sales, se cancela. ¿Salir?');

  return (
    <div className="space-y-4">
      <Notice>Tu INE o pasaporte se captura una sola vez, en DIGID, al momento de firmar.</Notice>
      <Card
        title={LABEL}
        titleRef={title}
        description="De no más de tres meses."
        {...(DOCUMENT_ICONS.proofOfAddress ? { icon: DOCUMENT_ICONS.proofOfAddress } : {})}
        action={
          <Badge tone={saved ? 'info' : 'neutral'}>
            {DOCUMENT_STATUS_LABELS[saved ? 'uploaded' : 'pending']}
          </Badge>
        }
      >
        <div className="space-y-3">
          <UploadStatus upload={upload} onRetry={start} onCancel={cancel} />
          {!isSending && saved ? (
            <SavedDocument
              folio={folio}
              label={LABEL}
              file={saved}
              // What was signed with is not replaced.
              replace={
                progress.signatures.includes('guarantor') ? undefined : (
                  <FileInputButton text="Reemplazar" name={`Reemplazar: ${LABEL}`} onPick={start} />
                )
              }
            />
          ) : null}
          {!isSending && !saved ? <FilePicker label={LABEL} onPick={start} /> : null}
        </div>
      </Card>
      {/* Who reads the documents, before choosing the file. */}
      <p className="text-sm text-muted">Tus documentos solo los compartes con la otra parte del acuerdo.</p>
      {saved && progress.guarantor === 'confirmed' ? (
        <ButtonLink href={ROUTES.formalize(folio)} fullWidth>
          Continuar a firmar
        </ButtonLink>
      ) : (
        <Button fullWidth disabled>
          Continuar a firmar
        </Button>
      )}
      <ButtonLink href={ROUTES.agreement(folio)} variant="ghost" fullWidth>
        Guardar borrador y continuar después
      </ButtonLink>
    </div>
  );
}
