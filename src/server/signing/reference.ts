import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { documentSchema, type SignableDocument } from '@/shared/domain/signing';

export interface SignedDocuments {
  documents: { type: SignableDocument; id: number }[];
  /** In the order of `SIGNING_PARTIES`. */
  signatoryIds: number[];
}

export class InvalidReferenceError extends Error {}

/**
 * The browser gets the numbers signed, so it can only ask for the documents this server handed to it.
 */
export function createReferenceCodec(secret: string) {
  const signatureOf = (payload: string): Buffer =>
    createHmac('sha256', secret).update(`yuntox-signing:v2:${payload}`).digest();

  return {
    encode({ documents, signatoryIds }: SignedDocuments): string {
      const list = documents.map(({ type, id }) => `${type}${id}`).join('-');
      const payload = `${list}_${signatoryIds.join('-')}`;
      return `${payload}.${signatureOf(payload).toString('base64url')}`;
    },
    decode(reference: string): SignedDocuments {
      const [payload = '', signature = ''] = reference.split('.');
      const expected = signatureOf(payload);
      const received = Buffer.from(signature, 'base64url');
      if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
        throw new InvalidReferenceError();
      }
      const [list = '', signatories = ''] = payload.split('_');
      return {
        documents: list.split('-').map((entry) => ({
          type: documentSchema.parse(entry.replace(/\d+$/, '')),
          id: Number(/\d+$/.exec(entry)?.[0]),
        })),
        signatoryIds: signatories.split('-').map(Number),
      };
    },
  };
}
