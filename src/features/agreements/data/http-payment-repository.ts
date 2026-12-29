import { z } from 'zod';
import { apiRequest, serverRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import { PAYMENT_STATES, type PaymentRepository } from '../domain/payment';
import { isProviderPage } from '../domain/temporary-url';

const cents = z.number().int().nonnegative();
const viewSchema = z.object({
  state: z.enum(PAYMENT_STATES),
  folio: z.string().nullish(),
  fee: z
    .object({ documentCents: cents, signatureCents: cents, vatCents: cents, totalCents: cents })
    .nullish(),
  dueOn: z.iso.date().nullish(),
});
const checkoutSchema = z.object({ checkoutUrl: z.url() });
const linkSchema = z
  .object({ token: z.string(), resendAvailableAt: z.iso.datetime({ offset: true }).nullish() })
  .transform(({ token, resendAvailableAt }) => ({
    token,
    ...(resendAvailableAt ? { resendAvailableAt } : {}),
  }));

const path = (folio: string) => `/agreements/${encodeURIComponent(folio)}`;

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
export const httpPaymentRepository: PaymentRepository = {
  async resolve(token, signal) {
    const { state, folio, fee, dueOn } = await serverRequest('/pay', {
      method: 'POST',
      body: { action: 'resolve', token },
      schema: viewSchema,
      ...(signal ? { signal } : {}),
    });
    return { state, ...(folio ? { folio } : {}), ...(fee ? { fee } : {}), ...(dueOn ? { dueOn } : {}) };
  },
  async checkout(token, idempotencyKey) {
    const session = await serverRequest('/pay', {
      method: 'POST',
      body: { action: 'checkout', token },
      schema: checkoutSchema,
      idempotencyKey,
    });
    if (!isProviderPage(session.checkoutUrl)) throw new AppError('unexpected', 'invalid-response');
    return session;
  },
  linkOf: (folio, signal) =>
    apiRequest(`${path(folio)}/payment`, { schema: linkSchema, ...(signal ? { signal } : {}) }),
  resendEmail: (folio, idempotencyKey) =>
    apiRequest(`${path(folio)}/payment-email`, { method: 'POST', schema: linkSchema, idempotencyKey }),
};
