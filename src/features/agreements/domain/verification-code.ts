import { fail, ok, type Result } from '@/shared/lib/result';

export const CODE_LENGTH = 6;
export const CODE_MINUTES = 10;
export const RESEND_SECONDS = 60;
export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export interface CodeState {
  /** Null when nothing was sent, as for a phone that was not invited: no input matches it. */
  code: string | null;
  sentAt: number;
  attempts: number;
  lockedUntil: number;
}

export const NO_CODE: CodeState = { code: null, sentAt: 0, attempts: 0, lockedUntil: 0 };

export const waitSeconds = ({ sentAt, lockedUntil }: CodeState, now: number): number =>
  Math.max(0, Math.ceil((Math.max(sentAt + RESEND_SECONDS * 1000, lockedUntil) - now) / 1000));

export function issueCode(
  state: CodeState,
  code: string | null,
  now: number,
): Result<CodeState, 'wait' | 'locked'> {
  if (now < state.lockedUntil) return fail('locked');
  if (waitSeconds(state, now) > 0) return fail('wait');
  // Attempts are counted across codes, so asking for another one does not give more guesses.
  const attempts = state.lockedUntil ? 0 : state.attempts;
  return ok({ code, sentAt: now, attempts, lockedUntil: 0 });
}

export type CodeOutcome = 'ok' | 'wrong' | 'expired' | 'locked';

export function checkCode(
  state: CodeState,
  input: string,
  now: number,
): { state: CodeState; outcome: CodeOutcome } {
  if (now < state.lockedUntil) return { state, outcome: 'locked' };
  if (!state.sentAt || now >= state.sentAt + CODE_MINUTES * 60_000) return { state, outcome: 'expired' };
  // A used code is spent: its date goes with it.
  if (state.code !== null && input === state.code) return { state: NO_CODE, outcome: 'ok' };
  const attempts = state.attempts + 1;
  if (attempts < MAX_ATTEMPTS) return { state: { ...state, attempts }, outcome: 'wrong' };
  return {
    state: { ...state, code: null, attempts, lockedUntil: now + LOCK_MINUTES * 60_000 },
    outcome: 'locked',
  };
}
