import { isPartyPhone } from './documents';
import type { AgreementCommand } from './lifecycle';
import type { Agreement } from './types';

/** The guarantor answers, delivers and signs as itself, and records how its document stands. */
const GUARANTOR_COMMANDS: readonly AgreementCommand['type'][] = [
  'acceptGuarantee',
  'declineGuarantee',
  'submitGuarantorProof',
  'withdrawGuarantorProof',
];
/** What the signing provider reports, which whoever is looking records. */
const PROVIDER_COMMANDS: readonly AgreementCommand['type'][] = ['prepareDocuments', 'voidDocuments'];

export const isForThisRole = (agreement: Agreement, command: AgreementCommand): boolean => {
  if (PROVIDER_COMMANDS.includes(command.type)) return true;
  if (GUARANTOR_COMMANDS.includes(command.type)) return agreement.role === 'guarantor';
  if (agreement.role !== 'guarantor') return true;
  return command.type === 'sign' && command.party === 'guarantor';
};

/** The guarantor that the agreement would have after the command, or undefined if it does not concern it. */
function namedContact(command: AgreementCommand, stored: Agreement) {
  if (command.type === 'replaceGuarantor') return command.guarantorContact;
  if (command.type === 'accept') return command.guarantorContact ?? stored.guarantorContact;
  if (command.type !== 'chooseSafeguards' && command.type !== 'changeTerms') return undefined;
  const chosen = command.type === 'chooseSafeguards' ? command : command.protection;
  if (!(chosen?.safeguards ?? stored.safeguards).includes('guarantor')) return undefined;
  return chosen?.guarantorContact ?? stored.guarantorContact;
}

/** A party cannot be its own guarantor. `stored` has what the view of who answers hides. */
export const namesPartyPhone = (
  command: AgreementCommand,
  stored: Agreement,
  partyPhones: readonly string[],
): boolean => {
  const contact = namedContact(command, stored);
  return contact !== undefined && isPartyPhone(contact.whatsapp, partyPhones);
};
