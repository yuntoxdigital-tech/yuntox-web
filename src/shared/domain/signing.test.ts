import { expect, it } from 'vitest';
import {
  peopleOf,
  signersSchema,
  signingRequestSchema,
  signingSessionSchema,
  type SigningSession,
} from './signing';

const ana = { party: 'creator', name: 'Ana López', email: 'ana@example.com' };
const luis = { party: 'counterparty', name: 'Luis Pérez', email: 'luis@example.com' };
const issuesOf = (signers: unknown) =>
  signersSchema.safeParse(signers).error?.issues.map(({ path }) => path.join('.'));

it('normalizes the email, because it identifies the person', () => {
  expect(signersSchema.parse([{ ...ana, email: ' ANA@Example.com ' }, luis])[0]?.email).toBe(ana.email);
});

it('rejects shared emails, wrong order and missing people', () => {
  expect(issuesOf([ana, { ...luis, email: 'Ana@example.com' }])).toEqual(['1.email']);
  expect(issuesOf([luis, ana])).toEqual(['0.party', '1.party']);
  expect(issuesOf([ana])).toEqual(['']);
});

it('never accepts a signing link that could run code', () => {
  const sessionWith = (signUrl: string) => ({
    reference: 'a',
    status: 'pending',
    documents: [
      {
        type: 'loanContract',
        status: 'pending',
        signers: [{ party: 'creator', name: 'Ana', signUrl, hasSigned: false }],
      },
    ],
  });
  expect(signingSessionSchema.safeParse(sessionWith('https://digid.example/a')).success).toBe(true);
  expect(signingSessionSchema.safeParse(sessionWith('javascript:alert(1)')).success).toBe(false);
});

it('asks for at least one document, without repeating it', () => {
  const documents = signingRequestSchema.shape.documents;
  expect(documents.safeParse(['loanContract', 'promissoryNote']).success).toBe(true);
  expect(documents.safeParse(['promissoryNote']).success).toBe(true);
  for (const wrong of [[], ['loanContract', 'loanContract'], ['receipt']])
    expect(documents.safeParse(wrong).success, String(wrong)).toBe(false);
});

const session = (contract: [boolean, string?], note: [boolean, string?]): SigningSession => ({
  reference: 'a',
  status: 'pending',
  documents: (
    [
      ['loanContract', contract],
      ['promissoryNote', note],
    ] as const
  ).map(([type, [hasSigned, signedAt]]) => ({
    type,
    status: 'pending' as const,
    signers: [{ party: 'creator' as const, name: 'Ana', hasSigned, ...(signedAt ? { signedAt } : {}) }],
  })),
});
const EARLY = '2026-12-29T16:00:00.000Z';
const LATE = '2026-12-30T05:00:00.000Z';

it('counts a person as signed with every document, dated by the last one', () => {
  expect(peopleOf(session([true, EARLY], [false]))[0]).toEqual({
    party: 'creator',
    name: 'Ana',
    hasSigned: false,
    missing: ['promissoryNote'],
  });
  for (const signatures of [session([true, LATE], [true, EARLY]), session([true, EARLY], [true, LATE])])
    expect(peopleOf(signatures)[0]).toMatchObject({ hasSigned: true, signedAt: LATE });
  // Without one of the dates nobody knows which signature was the last.
  expect(peopleOf(session([true, EARLY], [true]))[0]).not.toHaveProperty('signedAt');
});
