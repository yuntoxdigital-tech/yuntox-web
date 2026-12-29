import { describe, expect, it, vi } from 'vitest';
import { currentDemoAccount } from '@/shared/http/demo-account';
import { businessDate } from '@/shared/lib/dates';
import { rememberOpenedAccount } from '@/shared/lib/opened-account';
import { buildExampleAgreements } from './example-agreements';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { createDemoShareLinkRepository } from './demo-share-link-repository';
import { memoryStorage } from './memory-storage';

const OWNER = '5500000000';
const GUEST = '5511111111';
const THIRD = '5522222222';

const [sample] = buildExampleAgreements(new Date());
if (!sample) throw new Error('Missing examples');
const future = `${Number(businessDate().slice(0, 4)) + 1}-01-15`;
const input = {
  role: 'lender' as const,
  counterpartyName: 'Daniela',
  safeguards: [],
  quote: { ...sample.quote, terms: { ...sample.quote.terms, firstPaymentDate: future } },
};

async function setUp() {
  const storage = memoryStorage();
  let account = OWNER;
  const agreements = createDemoAgreementRepository(
    () => storage,
    () => account,
  );
  const links = createDemoShareLinkRepository(
    () => storage,
    () => account,
  );
  const draft = await agreements.create(input, 'one');
  const sent = await agreements.execute(draft, { type: 'send' }, 'two');
  const { token } = await links.create(sent, 'Ana Ficticia');
  const signInAs = (next: string) => void (account = next);
  return { storage, agreements, links, sent, token, signInAs };
}

const accept = { type: 'accept', name: 'Daniela Ficticia' } as const;

describe('sharing between two demo accounts', () => {
  it('shows the other account the proposal with the opposite role', async () => {
    const { links, token, signInAs, agreements } = await setUp();
    await agreements.create(input, 'private');
    signInAs(GUEST);
    const view = await links.resolve(token);
    expect(view.proposal).toMatchObject({
      role: 'borrower',
      isInitiator: false,
      initiatorName: 'Ana Ficticia',
    });
    // Opening it binds nothing and lists nothing.
    expect(await agreements.list()).toEqual([]);
  });

  it('shares only the answered agreement, and writes the answer on the owner record', async () => {
    const { links, token, sent, signInAs, agreements } = await setUp();
    await agreements.create(input, 'private');
    signInAs(GUEST);
    await links.respond(token, sent, accept, 'key');
    expect(await agreements.list()).toEqual([
      expect.objectContaining({ folio: sent.folio, role: 'borrower', isInitiator: false, status: 'active' }),
    ]);
    signInAs(OWNER);
    expect(await agreements.get(sent.folio)).toMatchObject({
      role: 'lender',
      isInitiator: true,
      status: 'active',
      responderName: 'Daniela Ficticia',
      // Only the last digits: enough to notice that the link reached somebody else.
      responderPhoneEnding: GUEST.slice(-4),
    });
    signInAs(GUEST);
    expect((await agreements.get(sent.folio)).responderPhoneEnding).toBeUndefined();
  });

  it('keeps who started it from answering, and a third account from seeing anything', async () => {
    const { links, token, sent, signInAs, agreements } = await setUp();
    await expect(links.respond(token, sent, accept, 'key')).rejects.toMatchObject({ code: 'own-proposal' });
    signInAs(GUEST);
    await links.respond(token, sent, { type: 'requestAdjustments', name: 'Daniela', comment: 'Menos' }, 'k');
    signInAs(THIRD);
    expect(await links.resolve(token)).toEqual({ state: 'invalid' });
    await expect(links.respond(token, sent, accept, 'key')).rejects.toMatchObject({ kind: 'notFound' });
    await expect(agreements.get(sent.folio)).rejects.toMatchObject({ kind: 'notFound' });
    expect(await agreements.list()).toEqual([]);
  });

  it('answers only the version that was seen, and shows the new one', async () => {
    const { links, token, sent, signInAs, agreements } = await setUp();
    signInAs(GUEST);
    const seen = (await links.resolve(token)).proposal;
    if (!seen) throw new Error('Missing proposal');
    signInAs(OWNER);
    const changed = await agreements.execute(
      sent,
      { type: 'changeTerms', terms: { counterpartyName: 'Daniela', quote: sent.quote } },
      'edit',
    );
    signInAs(GUEST);
    await expect(links.respond(token, seen, accept, 'key')).rejects.toMatchObject({ code: 'stale-version' });
    expect(await links.resolve(token)).toMatchObject({ state: 'valid', proposal: { version: 2 } });
    await links.respond(token, changed, accept, 'again');
    expect((await agreements.get(sent.folio)).status).toBe('active');
  });

  it('keeps one link per agreement, which always shows the current version', async () => {
    const { links, token, sent, signInAs, agreements } = await setUp();
    const changed = await agreements.execute(
      sent,
      { type: 'changeTerms', terms: { counterpartyName: 'Daniela', quote: sent.quote } },
      'edit',
    );
    expect((await links.create(changed)).token).toBe(token);
    signInAs('');
    expect(await links.resolve(token)).toEqual({ state: 'valid', kind: 'proposal' });
    signInAs(GUEST);
    expect(await links.resolve(token)).toMatchObject({ state: 'valid', proposal: { version: 2 } });
  });

  it('shows the new version to who had asked for changes, and only to that account', async () => {
    const { links, token, sent, signInAs, agreements } = await setUp();
    signInAs(GUEST);
    const asked = await links.respond(token, sent, { type: 'requestAdjustments', name: 'Daniela' }, 'k');
    signInAs(OWNER);
    const current = await agreements.get(asked.folio);
    await agreements.execute(
      current,
      { type: 'changeTerms', terms: { counterpartyName: 'Daniela', quote: sent.quote } },
      'edit',
    );
    signInAs(GUEST);
    expect(await links.resolve(token)).toMatchObject({
      state: 'valid',
      joinedFolio: sent.folio,
      proposal: { version: 2, isInitiator: false },
    });
    signInAs(THIRD);
    expect(await links.resolve(token)).toEqual({ state: 'invalid' });
  });

  it('keeps working with the links saved before, one per version', async () => {
    const { storage, links, token, sent, signInAs, agreements } = await setUp();
    const older = 'B'.repeat(22);
    const [saved] = JSON.parse(storage.getItem('yuntox.share-links') ?? '[]') as object[];
    storage.setItem(
      'yuntox.share-links',
      JSON.stringify([
        { ...saved, token: older, version: 1 },
        { ...saved, version: 2 },
      ]),
    );
    const changed = await agreements.execute(
      sent,
      { type: 'changeTerms', terms: { counterpartyName: 'Daniela', quote: sent.quote } },
      'edit',
    );
    expect((await links.create(changed)).token).toBe(token);
    signInAs(GUEST);
    for (const address of [older, token])
      expect(await links.resolve(address)).toMatchObject({ state: 'valid', proposal: { version: 2 } });
  });

  it('records the channel it was shared by, without touching the agreement', async () => {
    const { storage, links, sent, agreements } = await setUp();
    await links.recordChannel(sent, 'whatsapp');
    await links.recordChannel(sent, 'copy');
    expect(JSON.parse(storage.getItem('yuntox.share-links') ?? '[]')).toEqual([
      expect.objectContaining({
        channels: [
          expect.objectContaining({ channel: 'whatsapp' }),
          expect.objectContaining({ channel: 'copy' }),
        ],
      }),
    ]);
    // The same instant and version: the 30 days and what the other person saw do not move.
    expect(await agreements.get(sent.folio)).toMatchObject({ updatedAt: sent.updatedAt, version: 1 });
  });

  it('answers as a guest once another account signed in in another tab', async () => {
    const { links, token } = await setUp();
    vi.stubGlobal('document', { cookie: `yuntox_demo_account=${GUEST}` });
    rememberOpenedAccount(OWNER);
    const moved = createDemoShareLinkRepository(() => window.localStorage, currentDemoAccount);
    expect(await links.resolve(token)).toBeDefined();
    vi.stubGlobal('window', { localStorage: memoryStorage() });
    expect(await moved.resolve(token)).toMatchObject({ isSessionRejected: true });
    rememberOpenedAccount(null);
    vi.unstubAllGlobals();
  });

  it('does not repeat folios between accounts, renumbering one saved before when they clash', async () => {
    const { storage, links, token, sent, signInAs, agreements } = await setUp();
    signInAs(GUEST);
    const own = await agreements.create(input, 'mine');
    expect(own.folio).not.toBe(sent.folio);
    storage.setItem(`yuntox.agreements.v5.${GUEST}`, JSON.stringify([{ ...own, folio: sent.folio }]));
    const answered = await links.respond(token, sent, accept, 'key');
    expect(answered.folio).not.toBe(sent.folio);
    expect((await agreements.list()).map(({ folio }) => folio).sort()).toEqual(
      [sent.folio, answered.folio].sort(),
    );
    expect(await links.resolve(token)).toMatchObject({ joinedFolio: answered.folio });
  });
});
