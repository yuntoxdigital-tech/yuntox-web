import type { DeclineReason } from './guarantor';
import type { Agreement } from './types';
import type { CodeOutcome } from './verification-code';

/** Nothing about the loan or the people: the link may be opened by somebody else. */
export interface InvitationView {
  state: 'open' | 'expired' | 'closed' | 'invalid';
  /** The last digits of the invited phone. */
  phoneEnding?: string;
  /** This browser already confirmed the invited phone, or is signed in with it. */
  isVerified?: boolean;
}

export interface CodeRequest {
  waitSeconds: number;
  /** Only the demo, which sends nothing. */
  demoCode?: string;
}

export type GuarantorAnswer = { type: 'accept' } | { type: 'decline'; reason?: DeclineReason };

/** The page of the link of a guarantor, which opens without a session. */
export interface GuarantorInvitationRepository {
  resolve(token: string, signal?: AbortSignal): Promise<InvitationView>;
  /** The answer is the same for a phone that was not invited, which receives nothing. */
  requestCode(token: string, phone: string): Promise<CodeRequest>;
  verify(token: string, phone: string, code: string): Promise<{ outcome: CodeOutcome }>;
  /** The agreement as its guarantor reads it. Only after confirming the phone. */
  summary(token: string, signal?: AbortSignal): Promise<Agreement>;
  respond(token: string, seen: Agreement, answer: GuarantorAnswer): Promise<Agreement>;
  /** The invited phone, to create its account without another code. */
  account(token: string): Promise<{ phone: string; proof: string }>;
}
