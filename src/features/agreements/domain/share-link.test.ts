import { describe, expect, it } from 'vitest';
import { addDays } from '@/shared/lib/dates';
import { buildExampleAgreements } from '../data/example-agreements';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { createShareLink, createToken, isToken, LINK_DAYS, linkState } from './share-link';
import type { Agreement } from './types';

const NOW = '2026-12-28T18:00:00.000Z';
const TODAY = '2026-12-28';

const [sample] = buildExampleAgreements(new Date(NOW));
if (!sample) throw new Error('Missing examples');
/** Only a schedule that has not started can be shared. */
const quote = { ...sample.quote, terms: { ...sample.quote.terms, firstPaymentDate: '2099-02-01' } };
const draft = createDraft(
  'YTX-2026-00001',
  { role: 'lender', counterpartyName: 'Daniela', quote, safeguards: [] },
  NOW,
);
const after = (agreement: Agreement, command: AgreementCommand, at = NOW): Agreement => {
  const result = applyCommand(agreement, command, at);
  if (!result.ok) throw new Error(command.type);
  return result.value;
};
const sent = after(draft, { type: 'send' });
const link = createShareLink(sent, TODAY);

describe('share link token', () => {
  it('has 128 random bits, safe in an address', () => {
    const tokens = new Set(Array.from({ length: 200 }, createToken));
    expect(tokens.size).toBe(200);
    for (const token of tokens) expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it('takes its value from the random bytes only, never from the folio', () => {
    const zeros = () => new Uint8Array(16);
    expect(createToken(zeros)).toBe('A'.repeat(22));
    expect(link.token).not.toContain('00001');
    expect(createShareLink(sent, TODAY).token).not.toBe(link.token);
  });

  it('recognizes only the shape it produces', () => {
    expect(isToken(link.token)).toBe(true);
    for (const other of ['', sent.folio, link.token.slice(1), `${link.token}a`, '../../../../etc/passwd!!'])
      expect(isToken(other)).toBe(false);
  });
});

describe('share link state', () => {
  it('lasts 30 days', () => {
    expect(link).toMatchObject({ folio: sent.folio, expiresOn: addDays(TODAY, LINK_DAYS) });
    expect(LINK_DAYS).toBe(30);
  });

  it('is invalid without a link or without its agreement', () => {
    expect(linkState(undefined, sent, TODAY)).toBe('invalid');
    expect(linkState(link, undefined, TODAY)).toBe('invalid');
  });

  it('is valid for the whole last day and expires after it', () => {
    expect(linkState(link, sent, addDays(TODAY, 30))).toBe('valid');
    expect(linkState(link, sent, addDays(TODAY, 31))).toBe('expired');
  });

  it('expires by its own date while the proposal is not marked as sent', () => {
    const unsent = createShareLink(draft, TODAY);
    expect(linkState(unsent, draft, addDays(TODAY, 30))).toBe('valid');
    expect(linkState(unsent, draft, addDays(TODAY, 31))).toBe('expired');
  });

  it('is one link: it keeps opening after a new version, and 30 days count from the resend', () => {
    const resent = after(
      sent,
      { type: 'changeTerms', terms: { counterpartyName: 'Daniela', quote: sent.quote } },
      '2027-01-10T18:00:00.000Z',
    );
    expect(resent.version).toBe(2);
    expect(linkState(link, resent, '2027-02-09')).toBe('valid');
    expect(linkState(link, resent, '2027-02-10')).toBe('expired');
  });

  it.each<AgreementCommand>([
    { type: 'accept' },
    { type: 'decline' },
    { type: 'requestAdjustments' },
    { type: 'cancel' },
  ])('is closed after $type, however old it is', (command) => {
    const answered = after(sent, command);
    expect(linkState(link, answered, TODAY)).toBe('closed');
    expect(linkState(link, answered, addDays(TODAY, 90))).toBe('closed');
  });
});
