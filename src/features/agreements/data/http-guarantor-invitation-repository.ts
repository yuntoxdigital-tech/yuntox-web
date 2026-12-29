import { z } from 'zod';
import { sessionRequest } from '@/shared/http/api-client';
import { AppError } from '@/shared/http/app-error';
import { GUARANTOR_TERMS_VERSION } from '../domain/guarantor';
import type { GuarantorInvitationRepository } from '../domain/guarantor-invitation';
import { whatsappSchema } from '../domain/safeguards';
import { agreementSchema } from '../domain/types';

/** The proof of the confirmed phone, given by the API. It lasts as long as the tab. */
const proofKey = (token: string) => `yuntox.guarantor-proof.${token}`;
const readProof = (token: string): string | undefined => {
  try {
    return sessionStorage.getItem(proofKey(token)) ?? undefined;
  } catch {
    return undefined;
  }
};

const viewSchema = z.object({
  state: z.enum(['open', 'expired', 'closed', 'invalid']),
  phoneEnding: z.string().nullish(),
  isVerified: z.boolean().nullish(),
});
const codeSchema = z.object({ waitSeconds: z.number().int().nonnegative() });
const verifySchema = z.object({
  outcome: z.enum(['ok', 'wrong', 'expired', 'locked']),
  proof: z.string().nullish(),
});
const accountSchema = z.object({ phone: whatsappSchema });

async function ask<Schema extends z.ZodType>(
  action: string,
  token: string,
  schema: Schema,
  options: { body?: object; signal?: AbortSignal | undefined; idempotencyKey?: string } = {},
) {
  const { body = {}, signal, idempotencyKey } = options;
  const send = (asGuest: boolean) =>
    sessionRequest('/guarantor', {
      method: 'POST',
      // In the body, so the token does not end up in the logs of the addresses that were asked for.
      body: { action, token, proof: readProof(token), ...(asGuest ? { asGuest } : {}), ...body },
      schema,
      ...(signal ? { signal } : {}),
      ...(idempotencyKey ? { idempotencyKey } : {}),
    });
  try {
    return await send(false);
  } catch (error) {
    if (!(error instanceof AppError && error.kind === 'unauthorized')) throw error;
    // The session could not be renewed: the link still opens, as for anybody without one.
    return send(true);
  }
}

/** Assumed contract: replace paths and mapping once the OpenAPI document is published. */
export const httpGuarantorInvitationRepository: GuarantorInvitationRepository = {
  async resolve(token, signal) {
    const { state, phoneEnding, isVerified } = await ask('resolve', token, viewSchema, { signal });
    return { state, ...(phoneEnding ? { phoneEnding } : {}), isVerified: Boolean(isVerified) };
  },
  async requestCode(token, phone) {
    return ask('code', token, codeSchema, { body: { phone } });
  },
  async verify(token, phone, code) {
    const { outcome, proof } = await ask('verify', token, verifySchema, { body: { phone, code } });
    if (outcome === 'ok' && proof) sessionStorage.setItem(proofKey(token), proof);
    return { outcome };
  },
  summary: (token, signal) => ask('summary', token, agreementSchema, { signal }),
  respond: (token, { version, updatedAt }, answer) =>
    ask('respond', token, agreementSchema, {
      body: { version, updatedAt, answer, termsVersion: GUARANTOR_TERMS_VERSION },
      // The same answer to the same version is one answer.
      idempotencyKey: `guarantor-${version}-${updatedAt}-${answer.type}`,
    }),
  async account(token) {
    const proof = readProof(token);
    if (!proof) throw new AppError('forbidden', 'unverified');
    const { phone } = await ask('account', token, accountSchema);
    return { phone, proof };
  },
};
