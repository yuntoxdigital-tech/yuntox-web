import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface SignedDocument {
  documentId: number;
  /** In the order of `SIGNING_PARTIES`. */
  signatoryIds: number[];
}

export class InvalidReferenceError extends Error {}

/**
 * Document numbers are consecutive and lead to personal signing links, so the browser gets them signed: nobody
 * can ask for a document by guessing its number.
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
