import { expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { formalizationStep } from './formalization-step';
import { ownPartyOf } from './rules';
import { hasSignedDocument, signingWaitingOn } from './signing-reading';
import type { Agreement } from './types';

const [sample] = buildExampleAgreements(new Date('2026-12-23T18:00:00.000Z'));
if (!sample) throw new Error('Missing examples');
const TODAY = '2026-12-28';

const accepted: Agreement = {
  ...sample,
  role: 'borrower',
  isInitiator: true,
  status: 'accepted',
  safeguards: ['loanContract', 'proofOfAddress'],
  progress: {
    ...sample.progress,
    submittedEvidence: [],
    verifiedEvidence: [],
    signatures: [],
    feePaidWith: null,
  },
};
const withProgress = (progress: Partial<Agreement['progress']>): Agreement => ({
  ...accepted,
  progress: { ...accepted.progress, ...progress },
});
const paid = withProgress({ submittedEvidence: ['proofOfAddress'], feePaidWith: 'card' });
const signed = withProgress({ ...paid.progress, signatures: ['creator', 'counterparty'] });

it('gives the main button to one step at a time', () => {
  expect(formalizationStep(accepted, TODAY)).toBe('documents');
  expect(formalizationStep(withProgress({ submittedEvidence: ['proofOfAddress'] }), TODAY)).toBe('payment');
  expect(formalizationStep(paid, TODAY)).toBe('signatures');
  expect(formalizationStep(withProgress({ ...paid.progress, signatures: ['creator'] }), TODAY)).toBe(
    'waiting',
  );
  expect(formalizationStep(signed, TODAY)).toBe('formalize');
});

it('says what the signature waits for', () => {
  expect(signingWaitingOn(accepted)).toEqual(['los documentos del prestatario', 'el pago del servicio']);
  expect(signingWaitingOn(paid)).toEqual([]);
});

it('knows whose signature is the one of the screen', () => {
  expect(ownPartyOf(accepted)).toBe('creator');
  expect(ownPartyOf({ ...accepted, isInitiator: false })).toBe('counterparty');
  expect(ownPartyOf({ ...accepted, role: 'guarantor', isInitiator: false })).toBe('guarantor');
});

it('keeps the signed document in every later state, and only when it was signed', () => {
  for (const status of ['formalized', 'active', 'late', 'settled', 'cancelled'] as const)
    expect(hasSignedDocument({ ...signed, status })).toBe(true);
  expect(hasSignedDocument(signed)).toBe(false);
  expect(hasSignedDocument({ ...paid, status: 'cancelled' })).toBe(false);
});
