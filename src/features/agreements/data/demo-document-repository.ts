import { AppError } from '@/shared/http/app-error';
import { businessDate } from '@/shared/lib/dates';
import { cleanName, fileError, SIGNATURE_BYTES, sniffType } from '../domain/documents';
import type { DocumentRepository, UploadOptions } from '../domain/document-repository';
import type { AgreementRepository } from '../domain/repository';
import {
  canOperate,
  canSubmitDocuments,
  canSubmitGuarantorProof,
  requiredEvidence,
  withExpiry,
} from '../domain/rules';
import type { BlobStore } from './blob-store';

const STEPS = 8;

/** Stands in for the time a network takes, so progress and cancelling can be tried. */
async function simulateTransfer({ onProgress, signal }: UploadOptions, stepMs: number): Promise<void> {
  for (let step = 1; step <= STEPS; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, stepMs));
    signal.throwIfAborted();
    onProgress(step / STEPS);
  }
}

export function createDemoDocumentRepository(
  files: BlobStore,
  agreements: Pick<AgreementRepository, 'get'>,
  account: () => string,
  { stepMs = 120, hasConsent = () => true }: { stepMs?: number; hasConsent?: () => boolean } = {},
): DocumentRepository {
  const assertConsent = () => {
    if (!hasConsent()) throw new AppError('forbidden', 'identity-consent');
  };
  return {
    async upload(folio, safeguard, file, options) {
      const me = account();
      // Reading the agreement already refuses accounts that take no part.
      const agreement = withExpiry(await agreements.get(folio), businessDate());
      const isAllowed =
        agreement.role === 'guarantor'
          ? safeguard === 'proofOfAddress' && canSubmitGuarantorProof(agreement)
          : canSubmitDocuments(agreement) && requiredEvidence(agreement).includes(safeguard);
      if (!isAllowed) throw new AppError('forbidden');
      assertConsent();
      // What the server would check again.
      const head = new Uint8Array(await file.slice(0, SIGNATURE_BYTES).arrayBuffer());
      const type = sniffType(head);
      if (fileError(file, head) || !type) throw new AppError('validation');
      await simulateTransfer(options, stepMs);
      const id = crypto.randomUUID();
      // It may have been withdrawn while the file travelled.
      assertConsent();
      await files.put({ id, account: me, blob: new Blob([file], { type }), savedAt: Date.now() });
      return { id, name: cleanName(file.name.slice(-100)), type, size: file.size };
    },
    async open(folio, id) {
      const agreement = await agreements.get(folio);
      // Each one reads only what is listed for it: the parties never receive the proof of the guarantor.
      const isListed = canOperate(agreement)
        ? agreement.progress.files?.some((file) => file.id === id)
        : agreement.progress.guarantorProof?.id === id;
      if (!isListed) throw new AppError('forbidden');
      const stored = await files.get(id);
      if (!stored) throw new AppError('notFound');
      return stored.blob;
    },
    discard: (id) => files.delete(id),
  };
}
