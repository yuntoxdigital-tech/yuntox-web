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

it('rejects a stale version and an impossible command', async () => {
  const { folio } = await repository.create(input, 'k');
  await expect(repository.execute({ folio, version: 2 }, { type: 'send' }, 'k')).rejects.toMatchObject({
    code: 'stale-version',
  });
  await expect(repository.execute({ folio, version: 1 }, { type: 'accept' }, 'k')).rejects.toMatchObject({
    code: 'command-not-allowed',
  });
});

it('never overwrites unreadable data', async () => {
  const key = 'yuntox.agreements.v2.a';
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
