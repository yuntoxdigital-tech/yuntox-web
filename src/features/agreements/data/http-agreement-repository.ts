import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import type { AgreementRepository } from '../domain/repository';
import { agreementSchema } from '../domain/types';

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
const pathOf = (folio: string): string => `/agreements/${encodeURIComponent(folio)}`;
const withSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

export const httpAgreementRepository: AgreementRepository = {
  list: (signal) => apiRequest('/agreements', { schema: z.array(agreementSchema), ...withSignal(signal) }),
  get: (folio, signal) => apiRequest(pathOf(folio), { schema: agreementSchema, ...withSignal(signal) }),
  create: (input, idempotencyKey) =>
    apiRequest('/agreements', { method: 'POST', body: input, schema: agreementSchema, idempotencyKey }),
  execute: ({ folio, version, updatedAt }, command, idempotencyKey) =>
    apiRequest(`${pathOf(folio)}/commands`, {
      method: 'POST',
      body: { version, updatedAt, ...command },
      schema: agreementSchema,
      idempotencyKey,
    }),
};
