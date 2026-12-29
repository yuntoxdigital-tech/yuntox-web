import 'server-only';
import type { LoanQuote } from '@/shared/domain/loan';
import {
  SIGNING_PARTIES,
  type SigningParty,
  type SigningRequest,
  type SigningSession,
} from '@/shared/domain/signing';
import { createDigidClient } from '../digid/client';
import type { DigidConfig } from '../digid/config';
import { DigidError } from '../digid/error';
import { createAgreementDocument } from './agreement-document';
import { createReferenceCodec, InvalidReferenceError } from './reference';
import { toSigningSession } from './session';
import { SigningStartedError } from './signing-started-error';

/** Leaves time to cancel the document and answer before the 60 seconds of the route. */
const PREPARE_LIMIT_MS = 35_000;

/** The signing use cases, expressed with DIGID's services. */
export function createSigningService(config: DigidConfig) {
  const digid = createDigidClient(config);
  const references = createReferenceCodec(config.token);

  /** Without a viewer no signing link leaves the server. */
  async function read(reference: string, viewer?: SigningParty, client = digid): Promise<SigningSession> {
    const { documentId, signatoryIds } = references.decode(reference);
    return toSigningSession(reference, signatoryIds, await client.getDocument(documentId), viewer);
  }

  /** If it fails, the number in the log may be the only way to find a document that stays open. */
  async function cancelDocument(documentId: number): Promise<void> {
    try {
      await digid.cancelDocument(documentId);
    } catch (error) {
      const code = error instanceof DigidError ? error.code : 'unexpected';
      console.error(JSON.stringify({ event: 'digid-orphan-document', documentId, code }));
      throw error;
    }
  }

  return {
    read,

    /** The signal tells whether the browser still waits for the answer, which carries the only reference. */
    async prepare(request: SigningRequest, quote: LoanQuote, signal: AbortSignal): Promise<SigningSession> {
      const limited = createDigidClient(config, AbortSignal.timeout(PREPARE_LIMIT_MS));
      const { file, spots } = await createAgreementDocument(request, quote);
      // One at a time, in order.
      const signatoryIds: number[] = [];
      for (const signer of request.signers) signatoryIds.push(await limited.createSignatory(signer));
      const documentId = await limited.createDocument({
        name: `YUNTOX-PRUEBA-${request.folio}`,
        pdf: file,
        // Test documents ask for no identification.
        requiresId: false,
      });
      try {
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
        // Who prepares is the first signer.
        const session = await read(references.encode({ documentId, signatoryIds }), 'creator', limited);
        if (signal.aborted) throw new DigidError('unavailable', 'the browser left');
        return session;
      } catch (error) {
        // What failed first is what the person needs to know.
        await cancelDocument(documentId).catch(() => undefined);
        throw error;
      }
    },

    async invite(reference: string, party: SigningParty): Promise<void> {
      const { documentId, signatoryIds } = references.decode(reference);
      const signatoryId = signatoryIds[SIGNING_PARTIES.indexOf(party)];
      if (signatoryId === undefined) throw new InvalidReferenceError();
      await digid.inviteByEmail(documentId, signatoryId);
    },

    /** Asks first, because somebody may have signed since the person last saw the progress. */
    async cancel(reference: string): Promise<void> {
      const { status, signers } = await read(reference);
      if (status === 'cancelled') return;
      if (signers.some(({ hasSigned }) => hasSigned)) throw new SigningStartedError();
      await cancelDocument(references.decode(reference).documentId);
    },

    download: (reference: string): Promise<Blob> =>
      digid.downloadSignedPackage(references.decode(reference).documentId),
  };
}
export type SigningService = ReturnType<typeof createSigningService>;
