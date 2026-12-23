import { afterEach, expect, it, vi } from 'vitest';
import { buildExampleAgreements } from './example-agreements';
import { httpAgreementRepository } from './http-agreement-repository';

const [sample] = buildExampleAgreements(new Date('2026-12-23T18:00:00.000Z'));
if (!sample) throw new Error('Missing examples');
const { role, counterpartyName, quote, safeguards } = sample;

afterEach(() => vi.unstubAllGlobals());

it('sends the conditions, never the amounts, and does not need the fields of the demo', async () => {
  const { isExample, ...answer } = sample;
  expect(isExample).toBe(true);
  const fetchMock = vi.fn<typeof fetch>(async () => Response.json(answer));
  vi.stubGlobal('fetch', fetchMock);
  const bodyOf = (call: number) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body)) as unknown;

  const created = await httpAgreementRepository.create(
    { role: role === 'borrower' ? 'borrower' : 'lender', counterpartyName, quote, safeguards },
    'key',
  );
  expect(created.isExample).toBe(false);
  const changeTerms = { type: 'changeTerms', terms: { counterpartyName, quote } } as const;
  await httpAgreementRepository.execute(sample, changeTerms, 'key');
  expect(bodyOf(0)).toMatchObject({ counterpartyName, terms: quote.terms });
  expect(bodyOf(1)).toMatchObject({ type: 'changeTerms', terms: { counterpartyName, terms: quote.terms } });
  expect(JSON.stringify([bodyOf(0), bodyOf(1)])).not.toContain('installments"');
});
