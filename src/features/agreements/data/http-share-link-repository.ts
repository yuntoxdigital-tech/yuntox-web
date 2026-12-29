import { z } from 'zod';
import { apiRequest, sessionRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import type { ShareLinkRepository } from '../domain/share-link-repository';
import { agreementSchema } from '../domain/types';

const linkSchema = z.object({ token: z.string(), expiresOn: z.iso.date() });
const viewSchema = z.object({
  state: z.enum(['valid', 'expired', 'invalid', 'closed']),
  kind: z.enum(['proposal', 'request']).nullish(),
  folio: z.string().nullish(),
  proposal: agreementSchema.nullish(),
  joinedFolio: z.string().nullish(),
});

async function ask(token: string, asGuest: boolean, signal: AbortSignal | undefined) {
  const { state, kind, folio, proposal, joinedFolio } = await sessionRequest('/links', {
    method: 'POST',
    // In the body, so the token does not end up in the logs of the addresses that were asked for.
    body: { token, ...(asGuest ? { asGuest } : {}) },
    schema: viewSchema,
    ...(signal ? { signal } : {}),
  });
  return {
    state,
    ...(kind ? { kind } : {}),
    ...(folio ? { folio } : {}),
    ...(proposal ? { proposal } : {}),
    ...(joinedFolio ? { joinedFolio } : {}),
  };
}

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
export const httpShareLinkRepository: ShareLinkRepository = {
  create: ({ folio, version, updatedAt }) =>
    apiRequest(`/agreements/${encodeURIComponent(folio)}/link`, {
      method: 'POST',
      body: { version },
      schema: linkSchema,
      // The link never changes, but sending again gives it 30 more days: that is another answer.
      idempotencyKey: `link-${folio}-${version}-${updatedAt}`,
    }),
  async recordChannel({ folio }, channel) {
    await apiRequest(`/agreements/${encodeURIComponent(folio)}/link/channels`, {
      method: 'POST',
      body: { channel },
      schema: z.unknown(),
    });
  },
  respond: (token, { version, updatedAt }, command, idempotencyKey) =>
    apiRequest('/links/respond', {
      method: 'POST',
      body: { token, version, updatedAt, ...command },
      schema: agreementSchema,
      idempotencyKey,
    }),
  async resolve(token, signal) {
    try {
      return await ask(token, false, signal);
    } catch (error) {
      if (!(error instanceof AppError && error.kind === 'unauthorized')) throw error;
      // The session could not be renewed: the link still opens, as for anybody without one.
      return { ...(await ask(token, true, signal)), isSessionRejected: true };
    }
  },
};
