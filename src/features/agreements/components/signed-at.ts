import type { SigningParty } from '@/shared/domain/signing';
import { formatMoment } from '@/shared/lib/dates';
import type { Agreement } from '../domain/types';

/**
 * When a person signed, or nothing while it is missing. With a signing provider only its date counts; without
 * one, the moment the signature was recorded.
 */
export function signedAt({ events, progress }: Agreement, party: SigningParty): string | undefined {
  if (!progress.signatures.includes(party)) return undefined;
  const event = events.findLast(({ type, subject }) => type === 'sign' && subject === party);
  const hasProvider = events.some(({ type }) => type === 'prepareDocuments');
  const at = event?.signedAt ?? (hasProvider ? undefined : event?.at);
  return at && formatMoment(at);
}
