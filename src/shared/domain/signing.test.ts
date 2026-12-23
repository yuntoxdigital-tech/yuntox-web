import { expect, it } from 'vitest';
import { signersSchema, signingSessionSchema } from './signing';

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
  const signer = { party: 'creator', name: 'Ana', signUrl: 'javascript:alert(1)', hasSigned: false };
  expect(
    signingSessionSchema.safeParse({ reference: 'a', status: 'pending', signers: [signer] }).success,
  ).toBe(false);
});
