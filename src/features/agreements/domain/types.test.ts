import { expect, it } from 'vitest';
import { buildExampleAgreements } from '../data/example-agreements';
import { applyCommand, type AgreementCommand } from './lifecycle';
import { agreementSchema, type Agreement } from './types';

const NOW = '2026-12-23T18:00:00.000Z';
const sent = buildExampleAgreements(new Date(NOW))[4] as Agreement;

const run = (agreement: Agreement, command: AgreementCommand): Agreement => {
  const result = applyCommand(agreement, command, NOW);
  if (!result.ok) throw new Error(`Rejected ${command.type}`);
  return result.value;
};

it('reads null as absent in every optional field, so one record does not hide the list', () => {
  const terms = { counterpartyName: 'Carlos', quote: sent.quote };
  const revised = run(sent, { type: 'changeTerms', terms });
  const parsed = agreementSchema.parse({
    ...revised,
    isExample: null,
    closingReason: null,
    events: revised.events.map((event) => ({ ...event, subject: null, actor: null })),
    revisions: revised.revisions.map((revision) => ({ ...revision, safeguards: null, pledge: null })),
  });
  expect(parsed.isExample).toBe(false);
  expect(parsed.events[0]?.subject).toBeUndefined();
  expect(parsed.revisions[0]?.safeguards).toBeUndefined();
});

it('reads an unknown actor or closing reason as absent instead of rejecting the list', () => {
  const events = [{ type: 'accept', at: NOW, actor: 'notary' }];
  const parsed = agreementSchema.parse({ ...sent, events, closingReason: 'court', initiatorName: null });
  expect([parsed.events[0]?.actor, parsed.closingReason, parsed.initiatorName]).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});

it('reads null from the API as absent', () => {
  const answer = { ...sent, guarantorContact: null, pledge: null, adjustmentComment: null };
  const parsed = agreementSchema.parse(answer);
  expect([parsed.guarantorContact, parsed.pledge, parsed.adjustmentComment]).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});
