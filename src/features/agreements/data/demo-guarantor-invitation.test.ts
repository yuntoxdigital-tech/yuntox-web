import { describe, expect, it } from 'vitest';
import { businessDate } from '@/shared/lib/dates';
import { GUARANTOR_CONTACT, PROOF } from '../domain/guarantor.fixtures';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { createDemoGuarantorInvitationRepository } from './demo-guarantor-invitation-repository';
import { createDemoShareLinkRepository } from './demo-share-link-repository';
import { buildExampleAgreements } from './example-agreements';
import { memoryStorage } from './memory-storage';

const OWNER = '5500000000';
const BORROWER = '5511111111';
const AVAL = GUARANTOR_CONTACT.whatsapp;

const [sample] = buildExampleAgreements(new Date());
if (!sample) throw new Error('Missing examples');
const future = `${Number(businessDate().slice(0, 4)) + 1}-01-15`;
const quote = { ...sample.quote, terms: { ...sample.quote.terms, firstPaymentDate: future } };

/** Lender and borrower agreed and the service is paid, so the guarantor was just invited. */
async function setUp() {
  const storage = memoryStorage();
  const proofs = memoryStorage();
  let account = OWNER;
  let clock = Date.now();
  const read = () => account;
  const agreements = createDemoAgreementRepository(() => storage, read);
  const links = createDemoShareLinkRepository(() => storage, read);
  const invitations = createDemoGuarantorInvitationRepository(
    () => storage,
    () => proofs,
    read,
    () => clock,
  );
  const draft = await agreements.create(
    {
      role: 'lender',
      counterpartyName: 'Daniela',
      safeguards: ['guarantor'],
      quote,
    },
    'one',
  );
  const sent = await agreements.execute(draft, { type: 'send' }, 'two');
  const { token: share } = await links.create(sent, 'Ana Ficticia');
  account = BORROWER;
  const accepted = await links.respond(
    share,
    sent,
    { type: 'accept', name: 'Daniela Ficticia', guarantorContact: GUARANTOR_CONTACT },
    'key',
  );
  account = OWNER;
  const paid = await agreements.execute(
    await agreements.get(accepted.folio),
    { type: 'payFee', method: 'card' },
    'pay',
  );
  account = BORROWER;
  const { token = '' } = (await agreements.get(paid.folio)).progress.invitation ?? {};
  return {
    agreements,
    invitations,
    storage,
    folio: paid.folio,
    token,
    signInAs: (next: string) => void (account = next),
    wait: (ms: number) => void (clock += ms),
  };
}

async function confirmPhone({ invitations, token }: Awaited<ReturnType<typeof setUp>>) {
  const { demoCode = '' } = await invitations.requestCode(token, AVAL);
  return invitations.verify(token, AVAL, demoCode);
}

describe('the invitation of a guarantor in the demo', () => {
  it('reveals nothing about the loan or the people before the phone is confirmed', async () => {
    const world = await setUp();
    world.signInAs('');
    const view = await world.invitations.resolve(world.token);
    expect(view).toEqual({ state: 'open', phoneEnding: AVAL.slice(-4), isVerified: false });
    await expect(world.invitations.summary(world.token)).rejects.toMatchObject({ code: 'unverified' });
  });

  it('sends no code to another phone and does not let it in', async () => {
    const { invitations, token, signInAs } = await setUp();
    signInAs('');
    expect(await invitations.requestCode(token, '5599999999')).not.toHaveProperty('demoCode');
    expect(await invitations.verify(token, '5599999999', '000000')).toEqual({ outcome: 'wrong' });
  });

  it('limits the attempts and makes wait before another code', async () => {
    const { invitations, token, signInAs, wait } = await setUp();
    signInAs('');
    const { demoCode } = await invitations.requestCode(token, AVAL);
    await expect(invitations.requestCode(token, AVAL)).rejects.toMatchObject({ kind: 'tooManyRequests' });
    const wrong = demoCode === '000000' ? '111111' : '000000';
    for (let attempt = 0; attempt < 4; attempt += 1) await invitations.verify(token, AVAL, wrong);
    expect(await invitations.verify(token, AVAL, wrong)).toEqual({ outcome: 'locked' });
    wait(2 * 60_000);
    await expect(invitations.requestCode(token, AVAL)).rejects.toMatchObject({ kind: 'tooManyRequests' });
  });

  it('keeps the agreement out of the account of the guarantor until it accepts', async () => {
    const world = await setUp();
    world.signInAs(AVAL);
    expect(await world.agreements.list()).toEqual([]);
    const seen = await world.invitations.summary(world.token);
    await world.invitations.respond(world.token, seen, { type: 'accept' });
    expect(await world.agreements.list()).toMatchObject([{ folio: world.folio, role: 'guarantor' }]);
  });

  it('gives each one only what belongs to it', async () => {
    const world = await setUp();
    world.signInAs('');
    await confirmPhone(world);
    await world.invitations.respond(world.token, await world.invitations.summary(world.token), {
      type: 'accept',
    });
    world.signInAs(AVAL);
    const mine = await world.agreements.get(world.folio);
    expect(mine.pledge).toBeUndefined();
    expect(mine.responderName).toBeUndefined();
    expect(mine.progress.references).toBeUndefined();
    expect(mine.progress.files ?? []).toEqual([]);
    await world.agreements.execute(mine, PROOF, 'proof');
    // The other party keeps what the guarantor never received, and does not receive its proof.
    world.signInAs(OWNER);
    const theirs = await world.agreements.get(world.folio);
    expect(theirs.progress.guarantor).toBe('confirmed');
    expect(theirs.progress.guarantorProof).toBeUndefined();
    world.signInAs('5522222222');
    await expect(world.agreements.get(world.folio)).rejects.toMatchObject({ kind: 'notFound' });
  });

  it('kills the earlier link when another person is proposed', async () => {
    const world = await setUp();
    world.signInAs('');
    await confirmPhone(world);
    await world.invitations.respond(world.token, await world.invitations.summary(world.token), {
      type: 'decline',
      reason: 'cannot',
    });
    expect(await world.invitations.resolve(world.token)).toEqual({ state: 'closed' });
    world.signInAs(BORROWER);
    await world.agreements.execute(
      await world.agreements.get(world.folio),
      { type: 'replaceGuarantor', guarantorContact: { ...GUARANTOR_CONTACT, whatsapp: '5533333333' } },
      'again',
    );
    expect(await world.invitations.resolve(world.token)).toEqual({ state: 'invalid' });
  });
});
