import { afterEach, expect, it, vi } from 'vitest';
import { buildExampleAgreements } from './example-agreements';
import { httpAgreementRepository } from './http-agreement-repository';

const [sample] = buildExampleAgreements(new Date('2026-12-23T18:00:00.000Z'));
if (!sample) throw new Error('Missing examples');
const { role, counterpartyName, quote, safeguards } = sample;

afterEach(() => vi.unstubAllGlobals());

it('sends the conditions and the total that was seen, never the schedule, and does not need the fields of the demo', async () => {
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
  const seen = { terms: quote.terms, expectedTotalCents: quote.totalCents };
  expect(bodyOf(0)).toMatchObject({ ...seen, counterpartyName });
  expect(bodyOf(1)).toMatchObject({ type: 'changeTerms', terms: { ...seen, counterpartyName } });
  expect(JSON.stringify([bodyOf(0), bodyOf(1)])).not.toContain('installments"');
});
