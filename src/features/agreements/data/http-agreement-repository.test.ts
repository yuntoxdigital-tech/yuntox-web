import { afterEach, expect, it, vi } from 'vitest';
import { buildExampleAgreements } from './example-agreements';
import { hasUnreadableAgreements, httpAgreementRepository } from './http-agreement-repository';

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

it('rejects an answer that does not say who started the agreement', async () => {
  const answer: Record<string, unknown> = { ...sample };
  delete answer.isInitiator;
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async () => Response.json(answer)),
  );
  await expect(httpAgreementRepository.get(sample.folio)).rejects.toThrow();
});

it('never sends the commands that only the server runs', async () => {
  const fetchMock = vi.fn<typeof fetch>(async () => Response.json(sample));
  vi.stubGlobal('fetch', fetchMock);
  for (const command of [
    { type: 'sign', party: 'creator' },
    { type: 'formalize' },
    { type: 'payFee', method: 'card' },
    { type: 'startPayment' },
    { type: 'failPayment' },
    { type: 'prepareDocuments', document: 'a' },
    { type: 'voidDocuments' },
  ] as const)
    await expect(httpAgreementRepository.execute(sample, command, 'key')).rejects.toMatchObject({
      code: 'server-command',
    });
  expect(fetchMock).not.toHaveBeenCalled();
});

it('accepts the invitation without its link and keeps one format of phone', async () => {
  vi.stubGlobal('fetch', async () =>
    Response.json({
      ...sample,
      guarantorContact: { name: 'Persona Aval', whatsapp: '+52 55 1234 5678', email: '' },
      progress: { ...sample.progress, invitation: { sentOn: '2026-12-20' } },
    }),
  );
  const received = await httpAgreementRepository.get(sample.folio);
  expect(received.progress.invitation).toEqual({ sentOn: '2026-12-20' });
  expect(received.guarantorContact?.whatsapp).toBe('5512345678');
});

it('leaves out an agreement it cannot read, and says so, instead of losing the list', async () => {
  vi.stubGlobal('fetch', async () => Response.json([sample, { ...sample, folio: 'X', status: 'onHold' }]));
  const list = await httpAgreementRepository.list();
  expect(list.map(({ folio }) => folio)).toEqual([sample.folio]);
  expect(hasUnreadableAgreements()).toBe(true);
  vi.stubGlobal('fetch', async () => Response.json([sample]));
  await httpAgreementRepository.list();
  expect(hasUnreadableAgreements()).toBe(false);
});
