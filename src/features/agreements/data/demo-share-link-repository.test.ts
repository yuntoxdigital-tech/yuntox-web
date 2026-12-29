import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { createDemoShareLinkRepository } from './demo-share-link-repository';
import { buildExampleAgreements } from './example-agreements';
import { memoryStorage } from './memory-storage';

const [sample] = buildExampleAgreements(new Date());
if (!sample) throw new Error('Missing examples');
/** Only a schedule that has not started can be shared. */
const quote = { ...sample.quote, terms: { ...sample.quote.terms, firstPaymentDate: '2099-02-01' } };

async function setUp() {
  const storage = memoryStorage();
  let account = '5500000000';
  const links = createDemoShareLinkRepository(
    () => storage,
    () => account,
  );
  const agreements = createDemoAgreementRepository(
    () => storage,
    () => account,
  );
  const agreement = await agreements.create(
    { role: 'borrower', counterpartyName: 'Daniela', quote, safeguards: [] },
    'key',
  );
  return { links, agreements, agreement, storage, signInAs: (next: string) => void (account = next) };
}

describe('demo share links', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps the link, and its date is the one of the proposal, while the proposal lasts', async () => {
    vi.useFakeTimers();
    vi.setSystemTime('2026-12-01T18:00:00.000Z');
    const { links, agreements, agreement } = await setUp();
    const first = await links.create(agreement);
    vi.setSystemTime('2026-12-06T18:00:00.000Z');
    const sent = await agreements.execute(agreement, { type: 'send' }, 'send');
    expect(await links.create(sent)).toEqual({ token: first.token, expiresOn: '2027-01-05' });
    // Past the date the link had as a draft, inside the one of the proposal.
    vi.setSystemTime('2027-01-04T18:00:00.000Z');
    expect(await links.create(sent)).toEqual({ token: first.token, expiresOn: '2027-01-05' });
  });

  it('gives the same link while the version does not change', async () => {
    const { links, agreement } = await setUp();
    expect(await links.create(agreement)).toEqual(await links.create(agreement));
  });

  it('tells the folio only to who shared it', async () => {
    const { links, agreement, signInAs } = await setUp();
    const { token } = await links.create(agreement);
    expect(await links.resolve(token)).toEqual({ state: 'valid', kind: 'request', folio: agreement.folio });
    signInAs('');
    expect(await links.resolve(token)).toEqual({ state: 'valid', kind: 'request' });
    // Another account reads the proposal, not the folio of its owner.
    signInAs('5511111111');
    expect(await links.resolve(token)).toMatchObject({ state: 'valid', proposal: { isInitiator: false } });
    expect(await links.resolve(token)).not.toHaveProperty('folio');
  });

  it('says nothing about an altered token', async () => {
    const { links, agreement } = await setUp();
    const { token } = await links.create(agreement);
    const altered = (token.startsWith('A') ? 'B' : 'A') + token.slice(1);
    expect(await links.resolve(altered)).toEqual({ state: 'invalid' });
    expect(await links.resolve(agreement.folio)).toEqual({ state: 'invalid' });
  });

  it('reports a storage that cannot be read as an error, not as an invalid link', async () => {
    const { links, storage } = await setUp();
    storage.setItem('yuntox.share-links', '{broken');
    await expect(links.resolve('A'.repeat(22))).rejects.toMatchObject({ kind: 'storage' });
  });
});
