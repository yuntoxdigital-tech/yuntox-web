import { describe, expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { addDays, businessDate } from '@/shared/lib/dates';
import type { SafeguardId } from '../domain/safeguards';
import type { BlobStore, StoredFile } from './blob-store';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import { createDemoDocumentRepository } from './demo-document-repository';
import { createDemoPaymentRepository, RESEND_WAIT_MS } from './demo-payment-repository';
import { forgetFilesOf, sweepFiles } from './forget-documents';
import { memoryStorage } from './memory-storage';

const PDF = () => new File(['%PDF-1.7 ficticio'], 'recibo.pdf', { type: 'application/pdf' });
const options = () => ({ onProgress: () => undefined, signal: new AbortController().signal });

function memoryFiles(): BlobStore & { saved: Map<string, StoredFile> } {
  const saved = new Map<string, StoredFile>();
  return {
    saved,
    put: async (file) => void saved.set(file.id, file),
    get: async (id) => saved.get(id),
    delete: async (id) => void saved.delete(id),
    deleteByAccount: async (account, keep = new Set(), savedBefore = Number.POSITIVE_INFINITY) => {
      for (const file of [...saved.values()])
        if (file.account === account && !keep.has(file.id) && !((file.savedAt ?? 0) >= savedBefore))
          saved.delete(file.id);
    },
  };
}

/** An owner who lends and an agreement accepted without a second account. */
async function setUp(safeguards: SafeguardId[]) {
  const storage = memoryStorage();
  let account = 'owner';
  const who = () => account;
  const agreements = createDemoAgreementRepository(() => storage, who);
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
  let agreement = await agreements.create(
    { role: 'lender', counterpartyName: 'Daniela', quote: quote.value, safeguards },
    'key',
  );
  for (const type of ['send', 'accept'] as const)
    agreement = await agreements.execute(agreement, { type }, type);
  const files = memoryFiles();
  const documents = createDemoDocumentRepository(files, agreements, who, { stepMs: 0 });
  return {
    storage,
    agreements,
    agreement,
    files,
    documents,
    who,
    signInAs: (next: string) => (account = next),
  };
}

describe('files of the demo', () => {
  it('keeps them out of local storage and lets only the parties open them', async () => {
    const { documents, agreements, agreement, storage, signInAs } = await setUp(['proofOfAddress']);
    const file = await documents.upload(agreement.folio, 'proofOfAddress', PDF(), options());
    await agreements.execute(
      agreement,
      { type: 'submitEvidence', safeguard: 'proofOfAddress', file },
      'submit',
    );
    expect(await (await documents.open(agreement.folio, file.id)).text()).toContain('ficticio');
    expect(JSON.stringify(storage)).not.toContain('%PDF');
    await expect(documents.open(agreement.folio, 'another')).rejects.toMatchObject({ kind: 'forbidden' });
    signInAs('stranger');
    await expect(documents.open(agreement.folio, file.id)).rejects.toMatchObject({ kind: 'notFound' });
    await expect(documents.upload(agreement.folio, 'proofOfAddress', PDF(), options())).rejects.toMatchObject(
      { kind: 'notFound' },
    );
  });

  it('refuses what the content shows is not a document, what was not asked and a cancelled upload', async () => {
    const { documents, agreement, files } = await setUp(['proofOfAddress']);
    const page = new File(['<!doctype html>'], 'recibo.pdf', { type: 'application/pdf' });
    await expect(documents.upload(agreement.folio, 'proofOfAddress', page, options())).rejects.toMatchObject({
      kind: 'validation',
    });
    await expect(documents.upload(agreement.folio, 'pledge', PDF(), options())).rejects.toMatchObject({
      kind: 'forbidden',
    });
    const controller = new AbortController();
    const cancelled = documents.upload(agreement.folio, 'proofOfAddress', PDF(), {
      onProgress: () => controller.abort(),
      signal: controller.signal,
    });
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });
    expect(files.saved.size).toBe(0);
  });

  it('writes nothing once the consent is withdrawn, not even from a screen that still shows it', async () => {
    let isAuthorized = true;
    const { agreement, files, storage, who } = await setUp(['proofOfAddress']);
    const agreements = createDemoAgreementRepository(
      () => storage,
      who,
      () => isAuthorized,
    );
    const documents = createDemoDocumentRepository(files, agreements, who, {
      stepMs: 0,
      hasConsent: () => isAuthorized,
    });
    const file = await documents.upload(agreement.folio, 'proofOfAddress', PDF(), options());
    isAuthorized = false;
    await expect(
      agreements.execute(agreement, { type: 'submitEvidence', safeguard: 'proofOfAddress', file }, 'submit'),
    ).rejects.toMatchObject({ kind: 'forbidden', code: 'identity-consent' });
    await expect(documents.upload(agreement.folio, 'proofOfAddress', PDF(), options())).rejects.toMatchObject(
      {
        code: 'identity-consent',
      },
    );
    expect(files.saved.size).toBe(1);
  });

  it('deletes the copies that no agreement names, as after two replacements at once', async () => {
    const { documents, agreements, agreement, files } = await setUp(['proofOfAddress']);
    const orphan = await documents.upload(agreement.folio, 'proofOfAddress', PDF(), options());
    const kept = await documents.upload(agreement.folio, 'proofOfAddress', PDF(), options());
    await agreements.execute(
      agreement,
      { type: 'submitEvidence', safeguard: 'proofOfAddress', file: kept },
      'submit',
    );
    // A copy that has just arrived may still be on its way to the agreement.
    await sweepFiles('owner', agreements, files, Date.now() - 60_000);
    expect(files.saved.has(orphan.id)).toBe(true);
    await sweepFiles('owner', agreements, files, Date.now() + 1);
    expect([...files.saved.keys()]).toEqual([kept.id]);
  });

  it('deletes them when the consent is withdrawn', async () => {
    const { documents, agreements, agreement, files } = await setUp(['proofOfAddress']);
    const file = await documents.upload(agreement.folio, 'proofOfAddress', PDF(), options());
    await agreements.execute(
      agreement,
      { type: 'submitEvidence', safeguard: 'proofOfAddress', file },
      'submit',
    );
    await forgetFilesOf('owner', agreements, files);
    expect(files.saved.size).toBe(0);
    expect((await agreements.get(agreement.folio)).progress.submittedEvidence).toEqual([]);
  });
});

describe('payment link of the demo', () => {
  it('is paid once, says nothing about people and ignores who holds no link', async () => {
    const { storage, agreement, who, signInAs } = await setUp(['loanContract']);
    const payments = createDemoPaymentRepository(() => storage, who);
    const { token } = await payments.linkOf(agreement.folio);
    signInAs('');
    const view = await payments.resolve(token);
    expect(view).toMatchObject({ state: 'pending', folio: agreement.folio, fee: { totalCents: 19_900 } });
    expect(JSON.stringify(view)).not.toContain('Daniela');
    await payments.settle(token, 'paid');
    expect((await payments.resolve(token)).state).toBe('paid');
    await expect(payments.settle(token, 'paid')).rejects.toMatchObject({ kind: 'conflict' });
    await expect(payments.checkout(token, 'k')).rejects.toMatchObject({ kind: 'conflict' });
    expect((await payments.resolve('A'.repeat(22))).state).toBe('invalid');
  });

  it('waits before sending the email again, only for who pays', async () => {
    const { storage, agreement, who, signInAs } = await setUp(['loanContract']);
    let time = Date.now();
    const payments = createDemoPaymentRepository(
      () => storage,
      who,
      () => time,
    );
    await payments.resendEmail(agreement.folio, 'a');
    await expect(payments.resendEmail(agreement.folio, 'b')).rejects.toMatchObject({
      kind: 'tooManyRequests',
    });
    time += RESEND_WAIT_MS;
    await payments.resendEmail(agreement.folio, 'c');
    signInAs('stranger');
    await expect(payments.linkOf(agreement.folio)).rejects.toMatchObject({ kind: 'notFound' });
  });
});
