import { describe, expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { applyCommand, createDraft, type AgreementCommand } from './lifecycle';
import { asAval, GUARANTOR_CONTACT, PROOF } from './guarantor.fixtures';
import type { SafeguardId } from './safeguards';
import { isExpired, withExpiry } from './rules';
import { resultOf, situationOf, stageView, viewOf, type Situation } from './stage';
import type { Agreement } from './types';

const NOW = '2026-12-01T18:00:00.000Z';
// Started this month, so no installment is overdue yet.
const sample = buildExampleAgreements(new Date(NOW))[2];
if (!sample) throw new Error('Missing examples');

const run = (agreement: Agreement, ...commands: AgreementCommand[]): Agreement =>
  commands.reduce((current, command) => {
    const result = applyCommand(current, command, NOW);
    if (!result.ok) throw new Error(`Rejected ${command.type}`);
    return result.value;
  }, agreement);

const draft = (safeguards: SafeguardId[] = []): Agreement =>
  createDraft('YTX-1', { role: 'lender', counterpartyName: 'Daniela', quote: sample.quote, safeguards }, NOW);
const sent = (safeguards: SafeguardId[] = []) => run(draft(safeguards), { type: 'send' });

const details = { date: '5 dic 2026', installment: 'la cuota 3 de 12' };
const VIEWERS = [
  { role: 'lender', isInitiator: true },
  { role: 'borrower', isInitiator: true },
  { role: 'lender', isInitiator: false },
  { role: 'borrower', isInitiator: false },
  { role: 'guarantor', isInitiator: false },
] as const;

/** One cell per viewer, in the order above: the line and the action. `null` is a combination that cannot happen. */
type Cell = [string, string | null] | null;
type Row = [Situation, string, Cell, Cell, Cell, Cell, Cell];

const PARTY = 'quien inició el acuerdo';
const both = (line: string, action: string | null): Cell => [line, action];
const toShare = both(`Falta que ${PARTY} lo comparta`, null);
const toAnswer = both('Te toca responder la propuesta', 'respond');
/** Invited to lend: what arrived is a request. */
const toAnswerRequest = both('Te toca responder la solicitud', 'respond');
const toCorrect = both(`Ajustes solicitados: falta que ${PARTY} lo corrija`, null);
const correct = both('Ajustes solicitados: te toca modificar las condiciones', 'modify');
const waiting = both('Enviado, espera aceptación de Daniela', 'share');
const completion = both(`Falta que ${PARTY} complete la formalización`, 'formalize');
const guarantorAccepts = both('Esperando firma del aval', 'formalize');
const sign = both('Te toca firmar', 'formalize');
const guarantorSigns = both('Esperando firma del aval', 'formalize');
const theirs = both(`Falta la firma de ${PARTY}`, 'formalize');
const finish = both('Todo listo: falta completar la formalización', 'formalize');
const settled = both('Todos los pagos registrados', null);
const declined = both('No aceptaste la propuesta el 5 dic 2026', null);
const declinedRequest = both('No aceptaste la solicitud el 5 dic 2026', null);
const cancelled = both(`Cancelado por ${PARTY} el 5 dic 2026`, null);
const expired = both('Venció sin respuesta el 5 dic 2026', null);
const rejectedMine = both('Daniela no aceptó el 5 dic 2026', 'newProposal');
const cancelledMine = both('Cancelaste el acuerdo el 5 dic 2026', 'newProposal');
const expiredMine = both('Venció sin respuesta el 5 dic 2026', 'newProposal');

const TABLE: Row[] = [
  [
    'draft',
    'Creado',
    ['Falta que compartas la propuesta', 'review'],
    ['Falta que compartas la solicitud', 'review'],
    toShare,
    toShare,
    toShare,
  ],
  ['sent', 'Creado', waiting, waiting, toAnswerRequest, toAnswer, ['Esperando aceptación', null]],
  ['adjustments', 'Creado', correct, correct, toCorrect, toCorrect, toCorrect],
  [
    'documents',
    'Aceptado',
    ['Falta que Daniela entregue sus documentos', 'formalize'],
    ['Te toca entregar tus documentos', 'formalize'],
    [`Falta que ${PARTY} entregue sus documentos`, 'formalize'],
    ['Te toca entregar tus documentos', 'formalize'],
    ['Falta que el prestatario entregue sus documentos', null],
  ],
  [
    'payment',
    'Aceptado',
    ['Pendiente de pago: te toca completarlo', 'formalize'],
    ['Pendiente de pago: te toca completarlo', 'formalize'],
    completion,
    completion,
    ['Falta completar la formalización', null],
  ],
  [
    'guarantor',
    'Aceptado',
    guarantorAccepts,
    guarantorAccepts,
    guarantorAccepts,
    guarantorAccepts,
    ['Te toca aceptar participar como aval', null],
  ],
  [
    'guarantorData',
    'Aceptado',
    guarantorAccepts,
    guarantorAccepts,
    guarantorAccepts,
    guarantorAccepts,
    ['Te toca completar tus datos', null],
  ],
  [
    'guarantorMissing',
    'Aceptado',
    ['Falta que el prestatario proponga otro aval', 'formalize'],
    ['Tu aval no puede o no respondió: propón a otra persona', 'formalize'],
    ['Falta que el prestatario proponga otro aval', 'formalize'],
    ['Tu aval no puede o no respondió: propón a otra persona', 'formalize'],
    ['Tu invitación ya no está vigente', null],
  ],
  ['yourSignature', 'Aceptado', sign, sign, sign, sign, ['Te toca firmar', 'formalize']],
  ['guarantorSignature', 'Aceptado', guarantorSigns, guarantorSigns, guarantorSigns, guarantorSigns, null],
  [
    'theirSignature',
    'Aceptado',
    ['Falta la firma de Daniela', 'formalize'],
    ['Falta la firma de Daniela', 'formalize'],
    theirs,
    theirs,
    ['Faltan firmas de las partes', null],
  ],
  [
    'formalize',
    'Aceptado',
    finish,
    finish,
    finish,
    finish,
    ['Todo listo: falta completar la formalización', null],
  ],
  [
    'formalized',
    'Formalizado',
    ['Falta que Daniela confirme que recibió el dinero', null],
    ['Te toca confirmar que recibiste el dinero', 'confirmDisbursement'],
    [`Falta que ${PARTY} confirme que recibió el dinero`, null],
    ['Te toca confirmar que recibiste el dinero', 'confirmDisbursement'],
    ['Falta que el prestatario confirme que recibió el dinero', null],
  ],
  [
    'active',
    'Activo',
    ['Daniela debe pagar la cuota 3 de 12', 'registerPayment'],
    ['Te toca pagar la cuota 3 de 12', 'registerPayment'],
    [`Quien inició el acuerdo debe pagar la cuota 3 de 12`, 'registerPayment'],
    ['Te toca pagar la cuota 3 de 12', 'registerPayment'],
    ['El prestatario debe pagar la cuota 3 de 12', null],
  ],
  [
    'late',
    'Con atraso',
    ['Hay un pago vencido: Daniela debe pagar la cuota 3 de 12', 'registerPayment'],
    ['Hay un pago vencido: te toca pagar la cuota 3 de 12', 'registerPayment'],
    [`Hay un pago vencido: ${PARTY} debe pagar la cuota 3 de 12`, 'registerPayment'],
    ['Hay un pago vencido: te toca pagar la cuota 3 de 12', 'registerPayment'],
    ['Hay un pago vencido: el prestatario debe pagar la cuota 3 de 12', null],
  ],
  ['settled', 'Liquidado', settled, settled, settled, settled, settled],
  [
    'declined',
    'Cancelado',
    rejectedMine,
    rejectedMine,
    declinedRequest,
    declined,
    ['La propuesta no fue aceptada el 5 dic 2026', null],
  ],
  ['cancelled', 'Cancelado', cancelledMine, cancelledMine, cancelled, cancelled, cancelled],
  ['expired', 'Cancelado', expiredMine, expiredMine, expired, expired, expired],
];

const CASES = TABLE.flatMap(([situation, label, ...cells]) =>
  cells.flatMap((cell, index) => {
    const viewer = VIEWERS[index];
    if (!cell || !viewer) return [];
    const who = `${viewer.role} ${viewer.isInitiator ? 'who started' : 'invited'}`;
    return [{ situation, label, viewer, who, line: cell[0], action: cell[1] }];
  }),
);

it.each(CASES)('$situation seen by $who', ({ situation, label, viewer, line, action }) => {
  const view = stageView(situation, { ...viewer, counterpartyName: 'Daniela' }, details);
  expect([view.label, view.line, view.action]).toEqual([label, line, action]);
  // Who did not start it reads nothing about the cost or about the tasks of the owner.
  if (!viewer.isInitiator)
    expect(`${view.line} ${view.guidance}`).not.toMatch(
      /pago del servicio|pendiente de pago|costo|compartir|compártel|compartes|modifica las|reenvíal/i,
    );
});

describe('situation of a saved agreement', () => {
  const evidence: SafeguardId[] = ['officialId', 'proofOfAddress', 'pledge', 'promissoryNote', 'guarantor'];
  const accepted = run(sent(evidence), { type: 'accept' });
  const submitted = run(accepted, { type: 'submitEvidence', safeguard: 'proofOfAddress' });
  const paid = run(submitted, { type: 'payFee', method: 'card' });
  const invited = run(paid, { type: 'replaceGuarantor', guarantorContact: GUARANTOR_CONTACT });
  const taken = asAval(invited, NOW, { type: 'acceptGuarantee', version: '0.1' });
  const confirmed = asAval(taken, NOW, PROOF);
  const mine = run(confirmed, { type: 'sign', party: 'creator' });
  const parties = run(mine, { type: 'sign', party: 'counterparty' });
  const all = asAval(parties, NOW, { type: 'sign', party: 'guarantor' });
  const formalized = run(all, { type: 'formalize' });

  it.each([
    ['draft', draft()],
    ['sent', sent()],
    ['adjustments', run(sent(), { type: 'requestAdjustments' })],
    ['payment', accepted],
    ['payment', submitted],
    // Who did not start it reads about the documents while the payment is still pending.
    ['documents', { ...accepted, isInitiator: false }],
    ['documents', run(accepted, { type: 'payFee', method: 'card' })],
    ['guarantorMissing', paid],
    ['guarantor', invited],
    ['guarantorData', taken],
    ['preparing', confirmed],
    ['yourSignature', run(confirmed, { type: 'prepareDocuments', document: 'doc-1' })],
    ['theirSignature', mine],
    ['guarantorSignature', parties],
    ['formalize', all],
    ['formalized', formalized],
    ['active', run(formalized, { type: 'confirmDisbursement' })],
    ['late', { ...run(formalized, { type: 'confirmDisbursement' }), status: 'late' as const }],
    ['declined', run(sent(), { type: 'decline' })],
    ['cancelled', run(sent(), { type: 'cancel' })],
  ] as const)('%s', (situation, agreement) => {
    expect(situationOf(agreement, '2026-12-01')).toBe(situation);
  });

  it('activates a trust agreement when accepted and keeps its documents pending', () => {
    const active = run(sent(['officialId']), { type: 'accept' });
    expect(active.status).toBe('active');
    const delivered = run(active, { type: 'submitEvidence', safeguard: 'officialId' });
    expect(delivered.progress.submittedEvidence).toEqual(['officialId']);
  });
});

describe('expiry', () => {
  const agreement = sent();

  it('answers the whole day 30 and expires when day 31 starts in Mexico City', () => {
    expect(isExpired(agreement, '2026-12-16')).toBe(false);
    expect(isExpired(agreement, '2026-12-31')).toBe(false);
    expect(isExpired(agreement, '2027-01-01')).toBe(true);
    const closed = withExpiry(agreement, '2027-01-05');
    expect(closed).toMatchObject({ status: 'cancelled', closingReason: 'expired' });
    // The moment it closed, whenever it is read.
    expect(closed.updatedAt).toBe('2027-01-01T06:00:00.000Z');
    expect(viewOf(closed, '2027-03-01').line).toBe('Venció sin respuesta el 01 ene 2027');
    expect(situationOf(agreement, '2027-01-01')).toBe('expired');
    const lastMoment = '2027-01-01T05:59:00.000Z';
    expect(applyCommand(agreement, { type: 'accept' }, lastMoment).ok).toBe(true);
  });

  it('does not expire what was not sent or was answered', () => {
    for (const other of [draft(), run(agreement, { type: 'requestAdjustments' })])
      expect(isExpired(other, '2027-06-01')).toBe(false);
  });

  it.each(['accept', 'decline', 'cancel', 'requestAdjustments'] as const)(
    'rejects %s once expired',
    (type) => {
      expect(applyCommand(agreement, { type }, '2027-01-15T18:00:00.000Z').ok).toBe(false);
    },
  );
});

describe('result screen', () => {
  it.each([
    ['accepted', run(sent(['promissoryNote']), { type: 'accept' })],
    ['accepted', run(sent(), { type: 'accept' })],
    ['adjustments', run(sent(), { type: 'requestAdjustments' })],
    ['declined', run(sent(), { type: 'decline' })],
    ['cancelled', run(sent(), { type: 'cancel' })],
    ['expired', withExpiry(sent(), '2027-01-15')],
    [null, draft()],
    [null, sent()],
  ] as const)('%s', (result, agreement) => {
    expect(resultOf(agreement, '2026-12-01')).toBe(result);
    expect(resultOf({ ...agreement, isInitiator: false }, '2026-12-01')).toBeNull();
  });

  // After 15 days without completing the formalization both parties read it.
  it('tells both parties about the 15 days, and nothing to the guarantor', () => {
    const unpaid = run(sent(['promissoryNote']), { type: 'accept' });
    for (const isInitiator of [true, false])
      for (const role of ['lender', 'borrower'] as const)
        expect(resultOf({ ...unpaid, role, isInitiator }, '2027-03-01')).toBe('unpaid');
    expect(resultOf({ ...unpaid, role: 'guarantor', isInitiator: false }, '2027-03-01')).toBeNull();
  });
});
