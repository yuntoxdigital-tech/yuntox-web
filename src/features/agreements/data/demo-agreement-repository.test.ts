import { beforeEach, expect, it } from 'vitest';
import { changed, createDemoAgreementRepository, hasOutdatedAgreements } from './demo-agreement-repository';
import type { NewAgreement } from '../domain/types';
import { buildExampleAgreements } from './example-agreements';
import { memoryStorage } from './memory-storage';

let storage = memoryStorage();
let account = 'a';
const repository = createDemoAgreementRepository(
  () => storage,
  () => account,
);
const quote = buildExampleAgreements(new Date())[0]?.quote;
if (!quote) throw new Error('Missing example');
const input: NewAgreement = { role: 'lender', counterpartyName: 'Daniela', quote, safeguards: [] };

beforeEach(() => {
  storage = memoryStorage();
  account = 'a';
});

it('assigns consecutive folios and isolates accounts', async () => {
  const first = await repository.create(input, 'k1');
  const second = await repository.create(input, 'k2');
  expect([first.folio.slice(-5), second.folio.slice(-5)]).toEqual(['00478', '00479']);
  account = 'b';
  await expect(repository.list()).resolves.toEqual([]);
  await expect(repository.get(first.folio)).rejects.toMatchObject({ kind: 'notFound' });
});

it('returns the first agreement when the same operation is repeated', async () => {
  const first = await repository.create(input, 'same');
  await expect(repository.create(input, 'same')).resolves.toEqual(first);
  await expect(repository.list()).resolves.toHaveLength(1);
});

it('rejects an impossible command and anything decided over outdated data', async () => {
  const agreement = await repository.create(input, 'k');
  await expect(repository.execute(agreement, { type: 'accept' }, 'k')).rejects.toMatchObject({
    code: 'command-not-allowed',
  });
  const outdated = [
    { ...agreement, version: 2 },
    { ...agreement, updatedAt: '2020-01-01T00:00:00.000Z' },
  ];
  for (const seen of outdated) {
    await expect(repository.execute(seen, { type: 'send' }, 'k')).rejects.toMatchObject({
      code: 'stale-version',
    });
  }
});

it('reads an accepted trust agreement saved earlier as active, and leaves the others as they were', async () => {
  const trust = await repository.create(input, 'trust');
  const signed = await repository.create({ ...input, safeguards: ['promissoryNote'] }, 'signed');
  const saved = [trust, signed].map((agreement) => ({ ...agreement, status: 'accepted' }));
  storage.setItem('yuntox.agreements.v5.a', JSON.stringify(saved));
  await expect(repository.get(trust.folio)).resolves.toMatchObject({ status: 'active' });
  await expect(repository.get(signed.folio)).resolves.toMatchObject({ status: 'accepted' });
});

it('never overwrites unreadable data', async () => {
  const key = 'yuntox.agreements.v5.a';
  storage.setItem(key, '{broken');
  await expect(repository.list()).rejects.toMatchObject({ kind: 'storage' });
  await expect(repository.create(input, 'k')).rejects.toMatchObject({ kind: 'storage' });
  expect(storage.getItem(key)).toBe('{broken');
});

it('leaves agreements of the previous version untouched, says so and does not reuse their folios', async () => {
  const year = new Date().getFullYear();
  const legacy = JSON.stringify([{ folio: `YTX-${year}-00490` }]);
  storage.setItem('yuntox.agreements.v4.a', legacy);
  await expect(repository.list()).resolves.toEqual([]);
  expect(hasOutdatedAgreements(storage, 'a')).toBe(true);
  expect(hasOutdatedAgreements(storage, 'b')).toBe(false);
  const created = await repository.create(input, 'k');
  expect(created.folio.slice(-5)).toBe('00491');
  expect(storage.getItem('yuntox.agreements.v4.a')).toBe(legacy);
});

it('reads what was saved before knowing who started as started by the person', async () => {
  const created = await repository.create(input, 'k');
  const key = storage.key(0) ?? '';
  const old: Record<string, unknown> = { ...created };
  delete old.isInitiator;
  storage.setItem(key, JSON.stringify([old]));
  await expect(repository.get(created.folio)).resolves.toMatchObject({ isInitiator: true });
});

it('says that the installment was already registered, as in another tab, and not that the conditions changed', async () => {
  const seen = await repository.create(input, 'k');
  const elsewhere = { ...seen, progress: { ...seen.progress, paidInstallments: 1 } };
  expect(() => changed(elsewhere, seen, { type: 'registerPayment', installmentNumber: 1 })).toThrow(
    'installment-registered',
  );
});
