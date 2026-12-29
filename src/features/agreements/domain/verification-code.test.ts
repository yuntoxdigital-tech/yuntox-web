import { describe, expect, it } from 'vitest';
import { checkCode, issueCode, MAX_ATTEMPTS, NO_CODE, waitSeconds } from './verification-code';

const at = (seconds: number) => 1_000_000 + seconds * 1000;

describe('verification code', () => {
  const sent = issueCode(NO_CODE, '123456', at(0));
  if (!sent.ok) throw new Error('not issued');

  it('accepts the right code once, while it is valid', () => {
    expect(checkCode(sent.value, '123456', at(10)).outcome).toBe('ok');
    expect(checkCode(checkCode(sent.value, '123456', at(10)).state, '123456', at(11)).outcome).toBe(
      'expired',
    );
    expect(checkCode(sent.value, '123456', at(10 * 60)).outcome).toBe('expired');
  });

  it('makes the person wait before sending another', () => {
    expect(issueCode(sent.value, '222222', at(59))).toMatchObject({ ok: false, error: 'wait' });
    expect(waitSeconds(sent.value, at(59))).toBe(1);
    expect(issueCode(sent.value, '222222', at(60)).ok).toBe(true);
  });

  it('locks after too many wrong attempts, also across new codes, and opens again later', () => {
    let state = sent.value;
    for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt += 1) {
      const next = checkCode(state, '000000', at(attempt));
      expect(next.outcome).toBe('wrong');
      state = next.state;
    }
    const resent = issueCode(state, '222222', at(70));
    if (!resent.ok) throw new Error('not issued');
    const last = checkCode(resent.value, '000000', at(71));
    expect(last.outcome).toBe('locked');
    expect(checkCode(last.state, '222222', at(72)).outcome).toBe('locked');
    expect(issueCode(last.state, '333333', at(200))).toMatchObject({ ok: false, error: 'locked' });
    expect(issueCode(last.state, '333333', at(71 + 15 * 60)).ok).toBe(true);
  });

  it('never accepts anything when no code was issued, as with a phone that was not invited', () => {
    const silent = issueCode(NO_CODE, null, at(0));
    if (!silent.ok) throw new Error('not issued');
    expect(checkCode(silent.value, '', at(1)).outcome).toBe('wrong');
  });
});
