import { beforeEach, expect, it } from 'vitest';
import { createDemoAgreementRepository } from './demo-agreement-repository';
import type { NewAgreement } from '../domain/types';
import { buildExampleAgreements } from './example-agreements';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => void values.set(key, value),
};
let account = 'a';
const repository = createDemoAgreementRepository(
  () => storage,
  () => account,
);
const quote = buildExampleAgreements(new Date())[0]?.quote;
if (!quote) throw new Error('Missing example');
const input: NewAgreement = { role: 'lender', counterpartyName: 'Daniela', quote, safeguards: [] };

beforeEach(() => {
  values.clear();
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

it('never overwrites unreadable data', async () => {
  const key = 'yuntox.agreements.v4.a';
  values.set(key, '{broken');
  await expect(repository.list()).rejects.toMatchObject({ kind: 'storage' });
  await expect(repository.create(input, 'k')).rejects.toMatchObject({ kind: 'storage' });
  expect(values.get(key)).toBe('{broken');
});

it('loads examples once and removes only them', async () => {
  const own = await repository.create(input, 'k');
  await repository.addExamples();
  await repository.addExamples();
  await expect(repository.list()).resolves.toHaveLength(10);
  await repository.removeExamples();
  await expect(repository.list()).resolves.toMatchObject([{ folio: own.folio }]);
});
