import { describe, expect, it } from 'vitest';
import type { SigningSession } from '@/shared/domain/signing';
import { signedAt as readSignedAt } from '../components/signed-at';
import { applyCommand, type AgreementCommand } from './lifecycle';
import { noticesOf } from './notices';
import { asCounterparty, asGuarantor } from './participation';
import { listLine } from './list-line';
import { paymentStateOf } from './payment';
import { currentStatus } from './rules';
import { isSigningLapsed, isSigningOverdue, signingDueOn } from './signing-deadline';
import { ready, run } from './signing.fixtures';
import { resultOf, viewOf } from './stage';

const PREPARED = '2026-12-01T18:00:00.000Z';
// Accepted on November 30th: the fifteen days count from there, not from when the documents were prepared.
const DAY_14 = '2026-12-14';
const DAY_15 = '2026-12-15';
const DAY_16 = '2026-12-16';
const at = (day: string) => `${day}T18:00:00.000Z`;

const prepared = run(ready, PREPARED, { type: 'prepareDocuments', document: 'doc-1' });
const expire: AgreementCommand = { type: 'expireSigning' };
const session = (status: SigningSession['status'], signedAt?: string): SigningSession => ({
  reference: 'doc-1',
  status,
  documents: [
    {
      type: 'loanContract',
      status,
      signers: [
        {
          party: 'creator',
          name: 'Ana',
          hasSigned: status === 'completed',
          ...(signedAt ? { signedAt } : {}),
        },
      ],
    },
  ],
});

describe('time to sign', () => {
  it('counts fifteen days from the acceptance: the 15th still signs and the 16th does not', () => {
    expect(signingDueOn(prepared)).toBe(DAY_15);
    for (const day of [DAY_14, DAY_15]) {
      expect(isSigningOverdue(prepared, day)).toBe(false);
      expect(isSigningLapsed(prepared, session('pending'), day)).toBe(false);
      expect(applyCommand(prepared, expire, at(day)).ok).toBe(false);
    }
    expect(isSigningOverdue(prepared, DAY_16)).toBe(true);
    expect(isSigningLapsed(prepared, session('pending'), DAY_16)).toBe(true);
  });

  it('keeps the same last day when the documents are prepared late or prepared again', () => {
    const late = run(ready, at(DAY_14), { type: 'prepareDocuments', document: 'doc-1' });
    expect(signingDueOn(late)).toBe(DAY_15);
    const voided = run(late, at(DAY_14), { type: 'voidDocuments' });
    const again = run(voided, at(DAY_15), { type: 'prepareDocuments', document: 'doc-2' });
    expect(signingDueOn(again)).toBe(DAY_15);
  });

  it('ends by its dates alone, seen in the list and the notices, when no document was ever prepared', () => {
    for (const day of [DAY_14, DAY_15]) expect(currentStatus(ready, day)).toBe('accepted');
    expect(currentStatus(ready, DAY_16)).toBe('cancelled');
    expect(listLine(ready, DAY_16)).toMatch(/^Cancelado sin completar la formalización/);
    expect(resultOf(ready, DAY_16)).toBe('unpaid');
    for (const party of [ready, asCounterparty(ready)])
      expect(noticesOf([party], DAY_16).map(({ kind }) => kind)).toContain('unpaid');
    expect(noticesOf([asGuarantor(ready)], DAY_16).map(({ kind }) => kind)).toContain('guarantorCancelled');
    expect(applyCommand(ready, { type: 'prepareDocuments', document: 'doc-1' }, at(DAY_16)).ok).toBe(false);
    // With documents to sign, only the provider can tell.
    expect(currentStatus(prepared, DAY_16)).toBe('accepted');
  });

  it('leaves a trust agreement as it was', () => {
    const trust = { ...ready, safeguards: [] };
    expect(currentStatus(trust, '2027-06-01')).toBe(trust.status);
  });

  it('reads "Firmas pendientes" and who is missing while signing', () => {
    expect(viewOf(prepared, DAY_15)).toMatchObject({
      label: 'Aceptado',
      line: 'Firmas pendientes · Faltan: tú y Daniela',
    });
    const one = run(prepared, at(DAY_14), { type: 'sign', party: 'creator' });
    expect(listLine(one, DAY_15)).toBe('Firmas pendientes · Falta: Daniela');
  });

  it('closes as the automatic cancellation that already existed, without saying the service was not paid', () => {
    const closed = run(prepared, at(DAY_16), expire);
    expect(closed).toMatchObject({ status: 'cancelled', closingReason: 'unpaid' });
    expect(closed.events.at(-1)).toMatchObject({ type: 'expireSigning', actor: 'system' });
    expect(resultOf(closed, DAY_16)).toBe('unpaid');
    expect(paymentStateOf(closed, DAY_16)).toBe('cancelled');
  });

  it('keeps a signature made in time that the web learns about late', () => {
    for (const signedAt of [at(DAY_15), undefined])
      expect(isSigningLapsed(prepared, session('completed', signedAt), '2026-12-30')).toBe(false);
    const signed = run(prepared, at('2026-12-30'), { type: 'sign', party: 'creator', signedAt: at(DAY_15) });
    expect(signed.progress.signatures).toEqual(['creator']);
    expect(isSigningLapsed(prepared, session('completed', at(DAY_16)), '2026-12-30')).toBe(true);
  });

  it('does not end when everybody signed and the document does not read as completed yet', () => {
    expect(isSigningLapsed(prepared, { ...session('completed'), status: 'pending' }, DAY_16)).toBe(false);
  });

  it('tells the guarantor about the closing as about a cancellation', () => {
    const guarantor = asGuarantor(run(prepared, at(DAY_16), expire));
    expect(noticesOf([guarantor], DAY_16).map(({ kind }) => kind)).toContain('guarantorCancelled');
  });

  it('leaves both parties the notice of the other automatic cancellation', () => {
    const closed = run(prepared, at(DAY_16), expire);
    for (const party of [closed, asCounterparty(closed)])
      expect(noticesOf([party], DAY_16).map(({ kind }) => kind)).toContain('unpaid');
  });

  it('gives as signature date only the one of the provider, never the one of recording', () => {
    const sign = (signedAt?: string) =>
      readSignedAt(run(prepared, at(DAY_15), { type: 'sign', party: 'creator', signedAt }), 'creator');
    expect(sign()).toBeUndefined();
    expect(sign(at('2026-11-01'))).toBeUndefined();
    expect(sign(at(DAY_15))).toBeDefined();
  });

  it('never ends once every signature is there', () => {
    const complete = run(
      prepared,
      at(DAY_15),
      { type: 'sign', party: 'creator' },
      { type: 'sign', party: 'counterparty' },
    );
    expect(signingDueOn(complete)).toBeNull();
    expect(applyCommand(complete, expire, at('2027-06-01')).ok).toBe(false);
  });
});
