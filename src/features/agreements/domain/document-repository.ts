import type { DocumentFile } from './documents';
import type { SafeguardId } from './safeguards';

export interface UploadOptions {
  /** From 0 to 1. */
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}

export interface DocumentRepository {
  /** Stores the file. It counts once the agreement command that names it succeeds. */
  upload(folio: string, safeguard: SafeguardId, file: File, options: UploadOptions): Promise<DocumentFile>;
  /** The content, for who may read the agreement. */
  open(folio: string, id: string, signal?: AbortSignal): Promise<Blob>;
  /** Frees a replaced file. */
  discard(id: string): Promise<void>;
}
