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
import { createAgreementDocument } from './agreement-document';
import { createReferenceCodec, InvalidReferenceError } from './reference';
import { toSigningSession } from './session';
import { SigningStartedError } from './signing-started-error';

/** The signing use cases, expressed with DIGID's services. */
export function createSigningService(config: DigidConfig) {
  const digid = createDigidClient(config);
  const references = createReferenceCodec(config.token);

  async function read(reference: string): Promise<SigningSession> {
    const { documentId, signatoryIds } = references.decode(reference);
    return toSigningSession(reference, signatoryIds, await digid.getDocument(documentId));
  }

  return {
    read,

    async prepare(request: SigningRequest, quote: LoanQuote): Promise<SigningSession> {
      const { file, spots } = await createAgreementDocument(request, quote);
      // One at a time: simultaneous registrations make DIGID's database fail with a deadlock.
      const signatoryIds: number[] = [];
      for (const signer of request.signers) signatoryIds.push(await digid.createSignatory(signer));
      const documentId = await digid.createDocument({
        name: `YUNTOX-PRUEBA-${request.folio}`,
        pdf: file,
        // Test documents can be opened by anyone, so no identification is requested.
        requiresId: false,
      });
      try {
        await digid.assignSignatories(documentId, signatoryIds);
        await digid.startSigning({
          documentId,
          placements: spots.map((spot, index) => ({
            ...spot,
            signatoryId: signatoryIds[index] ?? 0,
            signatoryName: request.signers[index]?.name ?? '',
          })),
          isCertified: false,
          notify: false,
        });
        return await read(references.encode({ documentId, signatoryIds }));
      } catch (error) {
        // Nobody will know this document, so it must not stay open. The first failure is the one to report.
        await digid.cancelDocument(documentId).catch(() => undefined);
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
      await digid.cancelDocument(references.decode(reference).documentId);
    },

    download: (reference: string): Promise<Blob> =>
      digid.downloadSignedPackage(references.decode(reference).documentId),
  };
}
export type SigningService = ReturnType<typeof createSigningService>;
