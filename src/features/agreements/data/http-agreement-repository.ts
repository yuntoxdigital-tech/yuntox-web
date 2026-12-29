import { z } from 'zod';
import { apiRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import type { AgreementRepository } from '../domain/repository';
import { withSuggestedName, type AgreementCommand } from '../domain/lifecycle';
import { agreementSchema, type Agreement, type AgreementTerms } from '../domain/types';

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
const pathOf = (folio: string): string => `/agreements/${encodeURIComponent(folio)}`;
const withSignal = (signal?: AbortSignal) => (signal ? { signal } : {});

/** The API calculates the amounts. It receives the total only to check it against what the person saw. */
const withoutAmounts = <Input extends AgreementTerms>({ quote, ...rest }: Input) => ({
  ...rest,
  terms: withSuggestedName(quote).terms,
  expectedTotalCents: quote.totalCents,
});
const toCommandBody = (command: AgreementCommand) =>
  command.type === 'changeTerms' ? { ...command, terms: withoutAmounts(command.terms) } : command;

/**
 * The API runs these itself, from the payment and the signing providers, and refuses them from a browser. The web
 * does not even send them.
 */
const SERVER_ONLY: readonly AgreementCommand['type'][] = [
  'startPayment',
  'payFee',
  'failPayment',
  'prepareDocuments',
  'voidDocuments',
  'expireSigning',
  'sign',
  'formalize',
];

let unreadable = false;
/** Whether the last list left out an agreement that this version of the web cannot read. */
export const hasUnreadableAgreements = (): boolean => unreadable;

/** One value that is not known leaves out its agreement, never the whole list. */
function readable(items: unknown[]): Agreement[] {
  const parsed = items.map((item) => agreementSchema.safeParse(item));
  unreadable = parsed.some(({ success }) => !success);
  return parsed.flatMap(({ data }) => (data ? [data] : []));
}

export const httpAgreementRepository: AgreementRepository = {
  list: async (signal) =>
    readable(await apiRequest('/agreements', { schema: z.array(z.unknown()), ...withSignal(signal) })),
  get: (folio, signal) => apiRequest(pathOf(folio), { schema: agreementSchema, ...withSignal(signal) }),
  create: (input, idempotencyKey) =>
    apiRequest('/agreements', {
      method: 'POST',
      body: withoutAmounts(input),
      schema: agreementSchema,
      idempotencyKey,
    }),
  async execute({ folio, version, updatedAt }, command, idempotencyKey) {
    if (SERVER_ONLY.includes(command.type)) throw new AppError('forbidden', 'server-command');
    return apiRequest(`${pathOf(folio)}/commands`, {
      method: 'POST',
      body: { version, updatedAt, ...toCommandBody(command) },
      schema: agreementSchema,
      idempotencyKey,
    });
  },
};
