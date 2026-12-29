import { createHmac } from 'node:crypto';
import { expect, it } from 'vitest';
import { createReferenceCodec, InvalidReferenceError, type SignedDocuments } from './reference';

const codec = createReferenceCodec('secret');
const signed: SignedDocuments = {
  documents: [
    { type: 'loanContract', id: 4001 },
    { type: 'promissoryNote', id: 4002 },
  ],
  signatoryIds: [3001, 3003],
};

it('recovers the documents it encoded, each with its type', () => {
  expect(codec.decode(codec.encode(signed))).toEqual(signed);
});

it('rejects guessed, altered, foreign and earlier references', () => {
  const [payload = '', signature] = codec.encode(signed).split('.');
  const foreign = createReferenceCodec('another secret').encode(signed);
  const altered = `${payload.replace('4001', '4003')}.${signature}`;
  // The format of one document per agreement, signed with the same secret.
  const earlierPayload = '4001-3001-3003';
  const earlierSignature = createHmac('sha256', 'secret').update(`yuntox-signing:${earlierPayload}`);
  const earlier = `${earlierPayload}.${earlierSignature.digest('base64url')}`;
  for (const reference of ['', '4001', `${payload}.`, altered, foreign, earlier]) {
    expect(() => codec.decode(reference), reference).toThrow(InvalidReferenceError);
  }
});
