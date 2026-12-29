import { addDays, businessDate, type IsoDate } from '@/shared/lib/dates';
import { RESPONSE_DAYS, withExpiry } from './rules';
import type { Agreement } from './types';

export const LINK_DAYS = RESPONSE_DAYS;

/** 16 random bytes are 128 bits, written as 22 characters that need no escaping in an address. */
const TOKEN_BYTES = 16;

/** One link per agreement: it always shows the current version. */
export interface ShareLink {
  token: string;
  folio: string;
  /** Last day it opens while the proposal is not marked as sent. */
  expiresOn: IsoDate;
}

/** Ways of sending a link that can be told apart (the system sheet cannot). */
export type ShareChannel = 'whatsapp' | 'sms' | 'email' | 'copy';

export type LinkState = 'valid' | 'expired' | 'invalid' | 'closed';

/** What the public page may know. The folio only reaches who shared the link. */
export interface LinkView {
  state: LinkState;
  kind?: 'proposal' | 'request';
  folio?: string;
  /** The current proposal, for a signed-in account that may answer it. */
  proposal?: Agreement;
  /** The agreement of who already answered, opening its link again. With a proposal, it can answer again. */
  joinedFolio?: string;
  /** The session of this browser was rejected, so the answer is the one for a guest. */
  isSessionRejected?: boolean;
}

const randomBytes = () => crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));

export const createToken = (random: () => Uint8Array = randomBytes): string =>
  btoa(String.fromCharCode(...random()))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

export { isToken } from '@/shared/lib/token';

/** A sent proposal counts from the day it was sent; a link to a draft, from today. */
export const linkExpiresOn = ({ status, updatedAt }: Agreement, today: IsoDate): IsoDate =>
  addDays(status === 'sent' ? businessDate(new Date(updatedAt)) : today, LINK_DAYS);

export const createShareLink = (agreement: Agreement, today: IsoDate): ShareLink => ({
  token: createToken(),
  folio: agreement.folio,
  expiresOn: linkExpiresOn(agreement, today),
});

export function linkState(
  link: ShareLink | undefined,
  agreement: Agreement | undefined,
  today: IsoDate,
): LinkState {
  if (!link || !agreement) return 'invalid';
  const current = withExpiry(agreement, today);
  if (current.closingReason === 'expired') return 'expired';
  if (current.status !== 'draft' && current.status !== 'sent') return 'closed';
  // Once sent, the 30 days of the proposal count. Before that, only the ones of the link exist.
  if (current.status === 'draft' && today > link.expiresOn) return 'expired';
  return 'valid';
}
