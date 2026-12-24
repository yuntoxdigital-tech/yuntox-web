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
    interest: { method: 'simple', monthlyRateBps: 200 },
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
});

it('prepares, invites, reads and cancels in the DIGID sandbox', { timeout: 60_000 }, async () => {
  const config = readSigningConfig('localhost');
  if (!config) throw new Error('DIGID sandbox credentials are missing.');
  const quote = calculateQuote(request.terms);
  if (!quote.ok) throw new Error(quote.error);

  const service = createSigningService(config);
  const { reference, signers, status } = await service.prepare(
    request,
    quote.value,
    new AbortController().signal,
  );
  try {
    expect(status).toBe('pending');
    expect(signers.map(({ party, name }) => [party, name])).toEqual([
      ['creator', 'Ana Prueba'],
      ['counterparty', 'Luis Prueba'],
    ]);
    await service.invite(reference, 'counterparty');
    await expect(service.download(reference)).rejects.toMatchObject({ code: 'rejected' });
  } finally {
    await service.cancel(reference);
  }
  // Cancelling twice is not a failure for whoever clicks the button.
  await service.cancel(reference);
  expect((await service.read(reference)).status).toBe('cancelled');
});
