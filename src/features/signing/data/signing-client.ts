import { z } from 'zod';
import {
  signingSessionSchema,
  type SigningParty,
  type SigningRequest,
  type SigningSession,
} from '@/shared/domain/signing';
import { serverFile, serverRequest } from '@/shared/http/api-client';

/** Preparing a document takes several calls to DIGID. */
const PREPARE_TIMEOUT_MS = 60_000;
/** Longer than our server waits for DIGID, so its answer always arrives before we give up. */
const OPERATION_TIMEOUT_MS = 45_000;

const pathOf = (reference: string): string => `/signing/${encodeURIComponent(reference)}`;

export const signingClient = {
  prepare: (request: SigningRequest): Promise<SigningSession> =>
    serverRequest('/signing', {
      method: 'POST',
      body: request,
      schema: signingSessionSchema,
      timeoutMs: PREPARE_TIMEOUT_MS,
    }),
  read: (reference: string, party: SigningParty, signal?: AbortSignal): Promise<SigningSession> =>
    serverRequest(`${pathOf(reference)}?party=${party}`, {
      schema: signingSessionSchema,
      timeoutMs: OPERATION_TIMEOUT_MS,
      ...(signal ? { signal } : {}),
    }),
  invite: (reference: string, party: SigningParty): Promise<void> =>
    serverRequest(`${pathOf(reference)}/invitations`, {
      method: 'POST',
      body: { party },
      schema: z.void(),
      timeoutMs: OPERATION_TIMEOUT_MS,
    }),
  cancel: (reference: string): Promise<void> =>
    serverRequest(pathOf(reference), { method: 'DELETE', schema: z.void(), timeoutMs: OPERATION_TIMEOUT_MS }),
  download: (reference: string): Promise<Blob> =>
    serverFile(`${pathOf(reference)}/package`, OPERATION_TIMEOUT_MS),
};
