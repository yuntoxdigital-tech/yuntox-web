import { expect, it } from 'vitest';
import { createReferenceCodec, InvalidReferenceError } from './reference';

const codec = createReferenceCodec('secret');
const document = { documentId: 40155, signatoryIds: [15241, 15243] };

it('recovers the document it encoded', () => {
  expect(codec.decode(codec.encode(document))).toEqual(document);
});

it('rejects guessed, altered and foreign references', () => {
  const [, signature] = codec.encode(document).split('.');
  const foreign = createReferenceCodec('another secret').encode(document);
  for (const reference of ['', '40155', '40155-15241-15243.', `40156-15241-15243.${signature}`, foreign]) {
    expect(() => codec.decode(reference), reference).toThrow(InvalidReferenceError);
  }
});
