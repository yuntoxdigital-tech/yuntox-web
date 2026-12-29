import type { AgreementCommand } from './lifecycle';
import { isDocumentsComplete } from './rules';
import { actorOf } from './stage';
import type { Agreement } from './types';

function subjectOf(command: AgreementCommand): string | undefined {
  if ('safeguard' in command) return command.safeguard;
  if ('party' in command) return command.party;
  if ('method' in command) return command.method;
  if ('installmentNumber' in command) return String(command.installmentNumber);
  return undefined;
}

/** The provider's date, unless it is in the future or before the document was prepared. */
function signatureDate(command: AgreementCommand, { events }: Agreement, now: string): string | undefined {
  if (command.type !== 'sign' || !command.signedAt) return undefined;
  const prepared = events.findLast(({ type }) => type === 'prepareDocuments');
  if (!prepared) return undefined;
  const signed = Date.parse(command.signedAt);
  // The provider's dates have no fractions of a second.
  const earliest = Math.floor(Date.parse(prepared.at) / 1000) * 1000;
  return signed >= earliest && signed <= Date.parse(now) ? command.signedAt : undefined;
}

/** What a command leaves in the history, with what the system does because of it. */
export function eventsOf(
  command: AgreementCommand,
  before: Agreement,
  after: Agreement,
  now: string,
): Agreement['events'] {
  const subject = subjectOf(command);
  // Nobody acts when the time runs out.
  const actor =
    command.type === 'expireSigning' ? ('system' as const) : actorOf(before, command.type, subject);
  const signedAt = signatureDate(command, before, now);
  const event = {
    type: command.type,
    at: now,
    actor,
    // The state before, the state after and the version of each change.
    from: before.status,
    to: after.status,
    version: after.version,
    ...(subject ? { subject } : {}),
    ...(signedAt ? { signedAt } : {}),
    ...(command.type === 'rejectEvidence' ? { reason: command.reason.trim() } : {}),
  };
  const isJustComplete =
    command.type === 'submitEvidence' && !isDocumentsComplete(before) && isDocumentsComplete(after);
  const isInvitation = command.type === 'payFee' && after.progress.guarantor === 'invited';
  return [
    event,
    ...(isInvitation ? [{ type: 'inviteGuarantor', at: now, actor: 'system' as const }] : []),
    ...(isJustComplete ? [{ type: 'documentsComplete', at: now, actor }] : []),
  ];
}
