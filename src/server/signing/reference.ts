import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SignedDocument {
  documentId: number;
  /** In the order of `SIGNING_PARTIES`. */
  signatoryIds: number[];
}

export class InvalidReferenceError extends Error {}

/**
 * The browser gets the numbers signed, so it can only ask for the documents this server handed to it.
 */
export function createReferenceCodec(secret: string) {
  const signatureOf = (payload: string): Buffer =>
    createHmac('sha256', secret).update(`yuntox-signing:${payload}`).digest();

  return {
    encode({ documentId, signatoryIds }: SignedDocument): string {
      const payload = [documentId, ...signatoryIds].join('-');
      return `${payload}.${signatureOf(payload).toString('base64url')}`;
    },
    decode(reference: string): SignedDocument {
      const [payload = '', signature = ''] = reference.split('.');
      const expected = signatureOf(payload);
      const received = Buffer.from(signature, 'base64url');
      if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
        throw new InvalidReferenceError();
      }
      const [documentId = 0, ...signatoryIds] = payload.split('-').map(Number);
      return { documentId, signatoryIds };
    },
  };
}
