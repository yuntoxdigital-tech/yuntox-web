import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { addDays, businessDate } from '@/shared/lib/dates';
import type { AgreementCommand } from '../domain/lifecycle';
import { applyCommand } from '../domain/lifecycle';
import { noticesOf } from '../domain/notices';
import { asCounterparty } from '../domain/participation';
import { documentStatus } from '../domain/requirements';
import { isDocumentsComplete, withExpiry } from '../domain/rules';
import type { SafeguardId } from '../domain/safeguards';
import { viewOf } from '../domain/stage';
import type { Agreement } from '../domain/types';
import type { BlobStore, StoredFile } from './blob-store';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { createDemoPaymentRepository } from './demo-payment-repository';
import { forgetFilesOf } from './forget-documents';
import { memoryStorage } from './memory-storage';

const OWNER = '5500000000';
const OTHER = '5500000011';
const contacts = (first: string, second = '5500000002') => [
  { name: 'Persona Uno', relation: 'Familiar', whatsapp: first },
  { name: 'Persona Dos', relation: 'Trabajo', whatsapp: second },
];

function memoryFiles(): BlobStore & { saved: Map<string, StoredFile> } {
  const saved = new Map<string, StoredFile>();
  return {
    saved,
    put: async (file) => void saved.set(file.id, file),
    get: async (id) => saved.get(id),
    delete: async (id) => void saved.delete(id),
    deleteByAccount: async (account, keep = new Set()) => {
      for (const file of [...saved.values()])
        if (file.account === account && !keep.has(file.id)) saved.delete(file.id);
    },
  };
}

/** Who lends starts it and a second account answers, so the other person is the one that delivers. */
async function setUp(safeguards: SafeguardId[] = ['proofOfAddress', 'personalReferences', 'loanContract']) {
  const storage = memoryStorage();
  const key = `yuntox.agreements.v5.${OWNER}`;
  let account = OWNER;
  const signInAs = (next: string) => (account = next);
  const agreements = createDemoAgreementRepository(
    () => storage,
    () => account,
  );
  const start = addDays(businessDate(), 1);
  const quote = calculateQuote({
    name: 'Préstamo',
    principalCents: 1_000_000,
    interest: { method: 'fixed', amountCents: 0 },
    lateFee: { kind: 'daily', amountCents: 0 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: 2,
    startDate: start,
    firstPaymentDate: addDays(start, 30),
  });
  if (!quote.ok) throw new Error(quote.error);
  const created = await agreements.create(
    { role: 'lender', counterpartyName: 'Daniela', quote: quote.value, safeguards },
    'key',
  );
  const { folio } = created;
  const run = async (command: AgreementCommand) =>
    agreements.execute(await agreements.get(folio), command, crypto.randomUUID());
  await run({ type: 'send' });
  // The second account takes part, as after answering a shared link.
  const records = JSON.parse(storage.getItem(key) ?? '[]') as object[];
  storage.setItem(key, JSON.stringify(records.map((record) => ({ ...record, participant: OTHER }))));
  signInAs(OTHER);
  await run({ type: 'accept', name: 'Daniela' });
  const files = memoryFiles();
  const deliver = async () => {
    signInAs(OTHER);
    await files.put({ id: 'address', account: OTHER, blob: new Blob(['%PDF-']) });
    await run({
      type: 'submitEvidence',
      safeguard: 'proofOfAddress',
      file: { id: 'address', name: 'recibo.pdf', type: 'application/pdf', size: 5 },
    });
    await run({
      type: 'submitEvidence',
      safeguard: 'personalReferences',
      references: contacts('5500000001'),
    });
  };
  const viewAs = (next: string): Promise<Agreement> => {
    signInAs(next);
    return agreements.get(folio);
  };
  return { storage, key, agreements, run, signInAs, viewAs, files, deliver, folio };
}

const noticesAs = (agreement: Agreement) => noticesOf([agreement], businessDate());
const kindsAs = (agreement: Agreement) => noticesAs(agreement).map(({ kind }) => kind);

describe('withdrawing the identity consent', () => {
  it('takes files and references back from an unsigned agreement, for both accounts, and tells the other', async () => {
    const { deliver, agreements, files, viewAs } = await setUp();
    await deliver();
    await forgetFilesOf(OTHER, agreements, files);
    expect(files.saved.size).toBe(0);
    for (const account of [OWNER, OTHER]) {
      const view = await viewAs(account);
      expect(documentStatus(view, 'proofOfAddress')).toBe('pending');
      expect(view.progress.references).toBeUndefined();
    }
    expect(kindsAs(await viewAs(OWNER))).toContain('withdrawn');
    expect(kindsAs(await viewAs(OWNER))).not.toContain('complete');
    expect(kindsAs(await viewAs(OTHER))).not.toContain('withdrawn');
  });

  it('deletes what was delivered to a cancelled agreement, which reads as pending', async () => {
    const { deliver, agreements, files, viewAs, signInAs, run } = await setUp();
    await deliver();
    signInAs(OWNER);
    await run({ type: 'cancel' });
    signInAs(OTHER);
    await forgetFilesOf(OTHER, agreements, files);
    const view = await viewAs(OWNER);
    expect(files.saved.size).toBe(0);
    expect(documentStatus(view, 'proofOfAddress')).toBe('pending');
    expect(documentStatus(view, 'personalReferences')).toBe('pending');
    expect(isDocumentsComplete(view)).toBe(false);
  });

  it('keeps what a formalized agreement was made with', async () => {
    const { deliver, agreements, files, viewAs, signInAs, storage, key } = await setUp();
    await deliver();
    const saved = storage.getItem(key) ?? '';
    storage.setItem(key, saved.replace('"status":"accepted"', '"status":"formalized"'));
    signInAs(OTHER);
    await forgetFilesOf(OTHER, agreements, files);
    expect(files.saved.size).toBe(1);
    expect(documentStatus(await viewAs(OTHER), 'proofOfAddress')).toBe('uploaded');
  });

  it('deletes the files first, goes on after one agreement fails and can be tried again', async () => {
    const { deliver, agreements, files, viewAs, signInAs } = await setUp();
    await deliver();
    signInAs(OTHER);
    let shouldFail = true;
    const flaky = {
      list: () => agreements.list(),
      execute: (...args: Parameters<typeof agreements.execute>) =>
        shouldFail ? Promise.reject(new Error('one agreement')) : agreements.execute(...args),
    };
    await expect(forgetFilesOf(OTHER, flaky, files)).rejects.toThrow();
    expect(files.saved.size).toBe(0);
    shouldFail = false;
    await forgetFilesOf(OTHER, flaky, files);
    expect((await viewAs(OTHER)).progress.submittedEvidence).toEqual([]);
  });
});

describe('a payment in process has a way out', () => {
  it('goes back to pending when the provider says it failed', async () => {
    const { storage, folio } = await setUp();
    const payments = createDemoPaymentRepository(
      () => storage,
      () => OWNER,
    );
    const { token } = await payments.linkOf(folio);
    await payments.settle(token, 'processing');
    await payments.settle(token, 'failed');
    expect((await payments.resolve(token)).state).toBe('pending');
    await payments.settle(token, 'processing');
    await payments.settle(token, 'paid');
    expect((await payments.resolve(token)).state).toBe('paid');
  });

  it('is waited for three days after the last day to pay, and then the agreement closes', async () => {
    const { signInAs, run } = await setUp();
    signInAs(OWNER);
    const processing = await run({ type: 'startPayment' });
    const due = addDays(businessDate(), 15);
    expect(withExpiry(processing, addDays(due, 3)).status).toBe('accepted');
    expect(withExpiry(processing, addDays(due, 4))).toMatchObject({
      status: 'cancelled',
      closingReason: 'unpaid',
    });
    const late = `${addDays(due, 10)}T18:00:00.000Z`;
    expect(applyCommand(processing, { type: 'payFee', method: 'card' }, late).ok).toBe(false);
  });

  it('asks for neither continuing nor cancelling while it is confirmed', async () => {
    const { signInAs, run } = await setUp();
    signInAs(OWNER);
    const processing = await run({ type: 'startPayment' });
    expect(viewOf(processing, businessDate())).toMatchObject({
      line: 'Estamos confirmando tu pago',
      action: null,
    });
  });
});

describe('what notices say', () => {
  it('names the document and repeats neither for a replacement nor for new references', async () => {
    const { deliver, run, viewAs } = await setUp();
    await deliver();
    await run({ type: 'submitEvidence', safeguard: 'proofOfAddress' });
    await run({
      type: 'submitEvidence',
      safeguard: 'personalReferences',
      references: contacts('5500000003'),
    });
    const owner = await viewAs(OWNER);
    const uploaded = noticesAs(owner).filter(({ kind }) => kind === 'uploaded');
    expect(uploaded.map(({ document }) => document).sort()).toEqual(['personalReferences', 'proofOfAddress']);
    expect(kindsAs(owner).filter((kind) => kind === 'complete')).toHaveLength(1);
    // Both parties are told that the documentation is complete.
    expect(kindsAs(asCounterparty(owner))).toContain('complete');
  });

  it('keeps the reason of each rejection and takes back that all is complete', async () => {
    const { deliver, run, viewAs, signInAs } = await setUp();
    await deliver();
    signInAs(OWNER);
    await run({ type: 'rejectEvidence', safeguard: 'proofOfAddress', reason: 'Borroso' });
    expect(kindsAs(await viewAs(OWNER))).not.toContain('complete');
    signInAs(OTHER);
    await run({ type: 'submitEvidence', safeguard: 'proofOfAddress' });
    signInAs(OWNER);
    await run({ type: 'rejectEvidence', safeguard: 'proofOfAddress', reason: 'Vencido' });
    const rejected = noticesAs(await viewAs(OTHER)).filter(({ kind }) => kind === 'rejected');
    expect(rejected.map(({ detail }) => detail).sort()).toEqual(['Borroso', 'Vencido']);
  });

  it('tells nobody what they did themselves while standing in for the other person', async () => {
    const { deliver, viewAs } = await setUp();
    await deliver();
    const own = { ...(await viewAs(OWNER)), responderName: undefined };
    expect(kindsAs(own)).not.toContain('uploaded');
    expect(kindsAs(own)).not.toContain('complete');
  });

  it('tells the payment only to who paid: the other person reads no payment text', async () => {
    const { run, viewAs, signInAs } = await setUp();
    signInAs(OWNER);
    await run({ type: 'payFee', method: 'card' });
    const paid = async (account: string) =>
      noticesAs(await viewAs(account)).find(({ kind }) => kind === 'paid');
    expect((await paid(OWNER))?.amountCents).toBe(19_900);
    expect(await paid(OTHER)).toBeUndefined();
  });
});

// Any phone is valid for a reference.
describe('references', () => {
  it('takes any two valid and different phones', async () => {
    const { run, signInAs } = await setUp();
    signInAs(OTHER);
    await expect(
      run({ type: 'submitEvidence', safeguard: 'personalReferences', references: contacts(OWNER) }),
    ).resolves.toBeDefined();
  });
});

describe('only who pays starts or records a payment', () => {
  it.each([{ type: 'startPayment' }, { type: 'payFee', method: 'card' }] as const)(
    'refuses $type to who was invited',
    async (command) => {
      const { run, signInAs } = await setUp();
      signInAs(OTHER);
      await expect(run(command)).rejects.toMatchObject({ kind: 'conflict' });
    },
  );
});
