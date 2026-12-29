import { describe, expect, it } from 'vitest';
import { ownLinkOnly, signingStatusSchema } from './signing-status';

const signer = (party: 'creator' | 'counterparty' | 'guarantor', state = 'pending') => ({
  party,
  name: `Persona ${party}`,
  state,
  signUrl: `https://digid.example/${party}`,
});
const status = (state: string, ...states: string[]) =>
  signingStatusSchema.parse({
    state,
    documents: [
      {
        id: 'loanContract',
        state,
        signers: [signer('creator', states[0]), signer('counterparty', states[1])],
      },
    ],
  });
const links = (value: ReturnType<typeof status>) =>
  value.documents.flatMap(({ signers }) => signers.map(({ signUrl }) => signUrl));

describe('signing status', () => {
  it('keeps only the link of who is looking, whatever the answer carried', () => {
    expect(links(ownLinkOnly(status('pending'), 'counterparty'))).toEqual([
      undefined,
      'https://digid.example/counterparty',
    ]);
    expect(links(ownLinkOnly(status('pending'), 'guarantor'))).toEqual([undefined, undefined]);
  });

  it('keeps the link to try again after the identity failed, and none once signed or ended', () => {
    expect(links(ownLinkOnly(status('pending', 'identityFailed'), 'creator'))[0]).toBeDefined();
    expect(links(ownLinkOnly(status('pending', 'signed'), 'creator'))[0]).toBeUndefined();
    for (const state of ['completed', 'rejected', 'expired', 'cancelled'])
      expect(links(ownLinkOnly(status(state), 'creator'))[0]).toBeUndefined();
  });

  it('only takes links of web pages', () => {
    const parsed = signingStatusSchema.safeParse({
      state: 'pending',
      documents: [
        {
          id: 'loanContract',
          state: 'pending',
          signers: [{ ...signer('creator'), signUrl: 'javascript:alert(1)' }],
        },
      ],
    });
    expect(parsed.success).toBe(false);
  });
});
