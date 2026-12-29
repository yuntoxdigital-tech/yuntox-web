import { expect, it } from 'vitest';
import { calculateQuote } from '@/shared/domain/loan';
import { signingRequestSchema } from '@/shared/domain/signing';
import { readSigningConfig } from './availability';
import { createSigningService } from './service';

/** example.com is reserved: nobody receives the invitation. */
const request = signingRequestSchema.parse({
  folio: 'YTX-SANDBOX-1',
  creatorRole: 'borrower',
  terms: {
    name: 'Prueba',
    principalCents: 1_000_000,
    interest: { method: 'simple', periodRateBps: 200 },
    lateFee: { kind: 'daily', amountCents: 1_000 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: 12,
    startDate: '2027-01-01',
    firstPaymentDate: '2027-02-01',
  },
  signers: [
    { party: 'creator', name: 'Ana Prueba', email: 'ana.yuntox@example.com' },
    { party: 'counterparty', name: 'Luis Prueba', email: 'luis.yuntox@example.com' },
  ],
  documents: ['loanContract', 'promissoryNote'],
});

it(
  'prepares two documents, invites, reads and cancels them in the DIGID sandbox',
  { timeout: 90_000 },
  async () => {
    const config = readSigningConfig();
    if (!config) throw new Error('DIGID sandbox credentials are missing.');
    const quote = calculateQuote(request.terms);
    if (!quote.ok) throw new Error(quote.error);

    const service = createSigningService(config);
    const { reference, documents, status } = await service.prepare(
      request,
      quote.value,
      new AbortController().signal,
    );
    try {
      expect(status).toBe('pending');
      expect(documents.map(({ type }) => type)).toEqual(['loanContract', 'promissoryNote']);
      for (const { signers } of documents)
        expect(signers.map(({ party, name, hasSigned }) => [party, name, hasSigned])).toEqual([
          ['creator', 'Ana Prueba', false],
          ['counterparty', 'Luis Prueba', false],
        ]);
      await service.invite(reference, 'counterparty');
      await expect(service.download(reference, 'promissoryNote')).rejects.toMatchObject({ code: 'rejected' });
    } finally {
      await service.cancel(reference);
    }
    // Cancelling or closing twice is not a failure.
    await service.cancel(reference);
    await service.close(reference);
    const ended = await service.read(reference);
    expect(ended.documents.map((document) => document.status)).toEqual(['cancelled', 'cancelled']);
  },
);
