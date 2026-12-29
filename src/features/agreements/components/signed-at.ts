import type { SigningParty } from '@/shared/domain/signing';
import { formatMoment } from '@/shared/lib/dates';
import type { Agreement } from '../domain/types';

/** When the signature of a person was recorded, or nothing while it is missing. */
export function signedAt({ events, progress }: Agreement, party: SigningParty): string | undefined {
  if (!progress.signatures.includes(party)) return undefined;
  const event = events.findLast(({ type, subject }) => type === 'sign' && subject === party);
  return event && formatMoment(event.at);
}
