import 'server-only';
import type { LoanQuote } from '@/shared/domain/loan';
import {
  DOCUMENT_NAMES,
  SIGNING_PARTIES,
  type SignableDocument,
  type SigningParty,
  type SigningRequest,
  type SigningSession,
} from '@/shared/domain/signing';
import { createDigidClient } from '../digid/client';
import type { DigidConfig } from '../digid/config';
import { DigidError } from '../digid/error';
import type { SigningDocument } from '../digid/models';
import { createAgreementDocument } from './agreement-document';
import { createReferenceCodec, InvalidReferenceError, type SignedDocuments } from './reference';
import { toSigningSession, type TypedDocument } from './session';
import { SigningStartedError } from './signing-started-error';

/** Leaves time to cancel the documents and answer before the 60 seconds of the route. */
const PREPARE_LIMIT_MS = 35_000;

/** Waits for every task, so that one failure does not leave the others half done. */
async function settleAll(tasks: readonly Promise<void>[]): Promise<void> {
  const failed = (await Promise.allSettled(tasks)).find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
}

/**
 * Unless DIGID refused it, the document may exist without its number having arrived: its name, which carries
 * the folio and no personal data, is how to find it.
 */
function reportUnknownDocument(documentName: string, error: unknown): void {
  const code = error instanceof DigidError ? error.code : 'unexpected';
  if (code === 'rejected') return;
  console.error(JSON.stringify({ event: 'digid-orphan-document', documentName, code }));
}

/** If it fails, the number in the log may be the only way to find a document that stays open. */
function reportOrphan(documentId: number, error: unknown): void {
  const code = error instanceof DigidError ? error.code : 'unexpected';
  console.error(JSON.stringify({ event: 'digid-orphan-document', documentId, code }));
}

const isGone = (error: unknown): boolean => error instanceof DigidError && error.context.status === 404;

/** Still to be signed. When everybody signed it stays, even if it does not read as completed yet. */
const isOpen = ({ status, signatories }: SigningDocument, signatoryIds: readonly number[]): boolean =>
  status === 'pending' &&
  !signatoryIds.every((id) => signatories.find((signatory) => signatory.id === id)?.hasSigned);

const openOnes = (documents: readonly TypedDocument[], signed: SignedDocuments): number[] =>
  signed.documents
    .filter((_, index) => {
      const document = documents[index];
      return document !== undefined && isOpen(document, signed.signatoryIds);
    })
    .map(({ id }) => id);

/** The signing use cases, expressed with DIGID's services. */
export function createSigningService(config: DigidConfig) {
  const digid = createDigidClient(config);
  const references = createReferenceCodec(config.token);

  async function cancelDocument(documentId: number): Promise<void> {
    try {
      await digid.cancelDocument(documentId);
    } catch (error) {
      // DIGID no longer finds a document that was already cancelled.
      if (isGone(error)) return;
      reportOrphan(documentId, error);
      throw error;
    }
  }

  const cancelDocuments = (ids: readonly number[]): Promise<void> => settleAll(ids.map(cancelDocument));

  const readDocuments = (documents: SignedDocuments['documents'], client = digid): Promise<TypedDocument[]> =>
    Promise.all(documents.map(async ({ type, id }) => ({ type, ...(await client.getDocument(id)) })));

  /** The agreement ended: what is still open is cancelled, signed or not. A completed document stays. */
  async function close(reference: string): Promise<void> {
    const { documents, signatoryIds } = references.decode(reference);
    await settleAll(
      documents.map(async ({ id }) => {
        let document;
        try {
          document = await digid.getDocument(id);
        } catch (error) {
          if (isGone(error)) return;
          reportOrphan(id, error);
          throw error;
        }
        if (isOpen(document, signatoryIds)) await cancelDocument(id);
      }),
    );
  }

  /** Without a viewer no signing link leaves the server. */
  async function read(reference: string, viewer?: SigningParty, client = digid): Promise<SigningSession> {
    const { documents, signatoryIds } = references.decode(reference);
    const found = await readDocuments(documents, client).catch(async (error: unknown) => {
      // Without one of the documents the process is over: the others are closed too.
      if (isGone(error)) await close(reference).catch(() => undefined);
      throw error;
    });
    const session = toSigningSession(reference, signatoryIds, found, viewer);
    // One cancelled document ends the process. A failure is logged and tried again on the next read.
    if (session.status === 'cancelled')
      await cancelDocuments(openOnes(found, { documents, signatoryIds })).catch(() => undefined);
    return session;
  }

  return {
    read,

    /** The signal tells whether the browser still waits for the answer, which carries the only reference. */
    async prepare(request: SigningRequest, quote: LoanQuote, signal: AbortSignal): Promise<SigningSession> {
      const limited = createDigidClient(config, AbortSignal.timeout(PREPARE_LIMIT_MS));
      // One at a time, in order.
      const signatoryIds: number[] = [];
      for (const signer of request.signers) signatoryIds.push(await limited.createSignatory(signer));
      const documents: SignedDocuments['documents'] = [];
      try {
        for (const type of request.documents) {
          const { file, spots } = await createAgreementDocument(request, quote, type);
          const name = `YUNTOX-PRUEBA-${request.folio}-${DOCUMENT_NAMES[type].shortName}`;
          const documentId = await limited
            // Test documents ask for no identification.
            .createDocument({ name, pdf: file, requiresId: false })
            .catch((error: unknown) => {
              reportUnknownDocument(name, error);
              throw error;
            });
          documents.push({ type, id: documentId });
          await limited.assignSignatories(documentId, signatoryIds);
          await limited.startSigning({
            documentId,
            placements: spots.map((spot, index) => ({
              ...spot,
              signatoryId: signatoryIds[index] ?? 0,
              signatoryName: request.signers[index]?.name ?? '',
            })),
            isCertified: false,
            notify: false,
          });
        }
        // Who prepares is the first signer.
        const reference = references.encode({ documents, signatoryIds });
        const session = await read(reference, 'creator', limited);
        if (signal.aborted) throw new DigidError('unavailable', 'the browser left');
        return session;
      } catch (error) {
        // What failed first is what the person needs to know.
        await cancelDocuments(documents.map(({ id }) => id)).catch(() => undefined);
        throw error;
      }
    },

    /** Emails the link of each document that the person still has to sign. */
    async invite(reference: string, party: SigningParty): Promise<void> {
      const { documents, signatoryIds } = references.decode(reference);
      const signatoryId = signatoryIds[SIGNING_PARTIES.indexOf(party)];
      if (signatoryId === undefined) throw new InvalidReferenceError();
      const found = await readDocuments(documents);
      if (found.some(({ status }) => status === 'cancelled')) throw new InvalidReferenceError();
      const missing = found.filter(
        ({ status, signatories }) =>
          status === 'pending' && !signatories.find(({ id }) => id === signatoryId)?.hasSigned,
      );
      await settleAll(missing.map(({ id }) => digid.inviteByEmail(id, signatoryId)));
    },

    /** Asks first, because somebody may have signed since the person last saw the progress. */
    async cancel(reference: string): Promise<void> {
      const { documents, signatoryIds } = references.decode(reference);
      const found = await readDocuments(documents);
      const session = toSigningSession(reference, signatoryIds, found);
      const hasSignatures = session.documents.some(({ signers }) => signers.some((one) => one.hasSigned));
      if (session.status !== 'cancelled' && hasSignatures) throw new SigningStartedError();
      await cancelDocuments(openOnes(found, { documents, signatoryIds }));
    },

    close,

    async download(reference: string, type: SignableDocument): Promise<Blob> {
      const document = references.decode(reference).documents.find((candidate) => candidate.type === type);
      if (!document) throw new InvalidReferenceError();
      return digid.downloadSignedPackage(document.id);
    },
  };
}
export type SigningService = ReturnType<typeof createSigningService>;
