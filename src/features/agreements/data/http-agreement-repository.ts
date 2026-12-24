import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import type { AgreementRepository } from '../domain/repository';
import type { AgreementCommand } from '../domain/lifecycle';
import { agreementSchema, type AgreementTerms } from '../domain/types';

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
const pathOf = (folio: string): string => `/agreements/${encodeURIComponent(folio)}`;
const withSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

/** The API calculates the amounts. It receives the total only to check it against what the person saw. */
const withoutAmounts = <Input extends AgreementTerms>({ quote, ...rest }: Input) => ({
  ...rest,
  terms: quote.terms,
  expectedTotalCents: quote.totalCents,
});
const toCommandBody = (command: AgreementCommand) =>
  command.type === 'changeTerms' ? { ...command, terms: withoutAmounts(command.terms) } : command;

export const httpAgreementRepository: AgreementRepository = {
  list: (signal) => apiRequest('/agreements', { schema: z.array(agreementSchema), ...withSignal(signal) }),
  get: (folio, signal) => apiRequest(pathOf(folio), { schema: agreementSchema, ...withSignal(signal) }),
  create: (input, idempotencyKey) =>
    apiRequest('/agreements', {
      method: 'POST',
      body: withoutAmounts(input),
      schema: agreementSchema,
      idempotencyKey,
    }),
  execute: ({ folio, version, updatedAt }, command, idempotencyKey) =>
    apiRequest(`${pathOf(folio)}/commands`, {
      method: 'POST',
      body: { version, updatedAt, ...toCommandBody(command) },
      schema: agreementSchema,
      idempotencyKey,
    }),
};
