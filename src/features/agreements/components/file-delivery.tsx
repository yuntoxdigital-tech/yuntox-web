'use client';

import { useLeaveGuard } from '@/shared/ui/use-leave-guard';
import type { DocumentFile } from '../domain/documents';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { FileInputButton } from './file-input-button';
import { FilePicker } from './file-picker';
import { SavedDocument } from './saved-document';
import { UploadStatus } from './upload-status';
import type { AgreementAction } from './use-agreement-action';
import { useUpload } from './use-upload';

interface FileDeliveryProps {
  agreement: Agreement;
  safeguard: SafeguardId;
  action: AgreementAction;
  saved: DocumentFile | undefined;
  /** To bring the focus somewhere when the control that had it goes away. */
  onCancelled: () => void;
}

/** Picking a file and following it until it is recorded. */
export function FileDelivery({ agreement, safeguard, action, saved, onCancelled }: FileDeliveryProps) {
  const { upload, start, cancel } = useUpload(agreement, safeguard, action);
  const { label } = SAFEGUARDS[safeguard];
  const isSending = upload.phase === 'sending';
  useLeaveGuard(isSending, 'El archivo se está subiendo. Si sales, se cancela. ¿Salir?');
  const picker = saved ? (
    <SavedDocument
      folio={agreement.folio}
      label={label}
      file={saved}
      replace={<FileInputButton text="Reemplazar" name={`Reemplazar: ${label}`} onPick={start} />}
    />
  ) : (
    <FilePicker label={label} onPick={start} />
  );
  return (
    <>
      <UploadStatus
        upload={upload}
        onRetry={start}
        onCancel={() => {
          cancel();
          onCancelled();
        }}
      />
      {isSending ? null : picker}
    </>
  );
}
