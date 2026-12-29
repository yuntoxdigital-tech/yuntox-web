'use client';

import { useEffect, useRef, useState } from 'react';
import { AppError, describeError } from '@/shared/http/app-error';
import { documentRepository } from '../data/document-repository';
import { fileError, SIGNATURE_BYTES, type DocumentFile } from '../domain/documents';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';
import { AGREEMENT_MESSAGES } from './agreement-messages';
import type { AgreementAction } from './use-agreement-action';

export type Upload =
  | { phase: 'idle' }
  | { phase: 'rejected'; message: string }
  | { phase: 'sending'; file: File; progress: number }
  | { phase: 'failed'; file: File; message: string };

/** A copy that could not be deleted stays until the account signs out. */
export const discard = (id: string): void => void documentRepository.discard(id).catch(() => undefined);

/** Sends one file and then records it in the agreement. It can be cancelled and tried again. */
export function useUpload(
  agreement: Agreement,
  safeguard: SafeguardId,
  action: AgreementAction,
  /** Given when the file is the proof of the guarantor. */
  guarantor?: { name: string; email: string },
) {
  const [upload, setUpload] = useState<Upload>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);
  // The agreement may change while a file travels: it is recorded on what the screen shows by then.
  const latest = useRef({ agreement, action });
  useEffect(() => {
    latest.current = { agreement, action };
  });
  useEffect(() => () => controller.current?.abort(), []);

  const record = (file: File, saved: DocumentFile) => {
    const { progress } = latest.current.agreement;
    const replaced = guarantor
      ? progress.guarantorProof
      : progress.files?.find((item) => item.safeguard === safeguard);
    latest.current.action.run(
      guarantor
        ? { type: 'submitGuarantorProof', file: saved, ...guarantor }
        : { type: 'submitEvidence', safeguard, file: saved },
      {
        success: 'Documento cargado.',
        onDone: () => {
          setUpload({ phase: 'idle' });
          if (replaced) discard(replaced.id);
        },
        onError: () => {
          // Nothing names this copy: a new attempt sends another one.
          discard(saved.id);
          setUpload({
            phase: 'failed',
            file,
            message: 'El archivo no quedó registrado. Inténtalo de nuevo.',
          });
        },
      },
    );
  };

  const start = async (file: File) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    try {
      const head = new Uint8Array(await file.slice(0, SIGNATURE_BYTES).arrayBuffer());
      const invalid = fileError(file, head);
      if (invalid) return setUpload({ phase: 'rejected', message: invalid });
      setUpload({ phase: 'sending', file, progress: 0 });
      const saved = await documentRepository.upload(agreement.folio, safeguard, file, {
        signal: current.signal,
        onProgress: (progress) => setUpload({ phase: 'sending', file, progress }),
      });
      if (current.signal.aborted) discard(saved.id);
      else record(file, saved);
    } catch (error) {
      if (current.signal.aborted) return;
      const known = error instanceof AppError ? error : new AppError('unexpected');
      const message = describeError(known, AGREEMENT_MESSAGES);
      setUpload({ phase: 'failed', file, message });
    }
  };

  const cancel = () => {
    controller.current?.abort();
    setUpload({ phase: 'idle' });
  };

  return { upload, start: (file: File) => void start(file), cancel };
}
