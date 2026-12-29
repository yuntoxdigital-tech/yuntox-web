import { capitalize } from '@/shared/lib/capitalize';
import type { SigningParty } from '@/shared/domain/signing';
import { creatorRole } from './noun';
import { ownPartyOf, signableDocuments } from './rules';
import { SAFEGUARDS } from './safeguards';
import type { Agreement } from './types';

type Side = 'lender' | 'borrower' | 'guarantor';

export const SIDE_ROLES: Record<Side, string> = {
  lender: 'Acreedor',
  borrower: 'Deudor',
  guarantor: 'Aval y obligado solidario',
};

export interface Participant {
  party: SigningParty;
  side: Side;
  name: string;
  role: string;
  isOwn: boolean;
}

/** Lender, borrower and guarantor, always by name: a document never says "Tú". */
export function participants(agreement: Agreement): Participant[] {
  const { role, counterpartyName, lenderName, initiatorName, responderName, guarantorContact } = agreement;
  const creator = initiatorName ?? 'Quien inició el acuerdo';
  // The guarantor gets no side for who started it, but knows both names.
  const creatorSide = creatorRole(agreement) ?? (counterpartyName === initiatorName ? 'borrower' : 'lender');
  const person = (side: Side, party: SigningParty, name: string): Participant => ({
    party,
    side,
    name: capitalize(name),
    role: SIDE_ROLES[side],
    isOwn: party === ownPartyOf(agreement),
  });
  const nameOf = (side: 'lender' | 'borrower') => {
    if (role === 'guarantor') return side === 'lender' ? (lenderName ?? 'Quien presta') : counterpartyName;
    return side === creatorSide ? creator : (responderName ?? counterpartyName);
  };
  const partyOfSide = (side: 'lender' | 'borrower') => (side === creatorSide ? 'creator' : 'counterparty');
  return [
    person('lender', partyOfSide('lender'), nameOf('lender')),
    person('borrower', partyOfSide('borrower'), nameOf('borrower')),
    ...(agreement.safeguards.includes('guarantor')
      ? [person('guarantor', 'guarantor', guarantorContact?.name ?? 'Aval')]
      : []),
  ];
}

const DOCUMENT_ROWS: Record<Side, string> = {
  lender: 'Prestamista (acreedor)',
  borrower: 'Prestatario (deudor)',
  guarantor: 'Aval y obligado solidario',
};

/** Who is who in a document. */
export const partyNames = (agreement: Agreement): [string, string][] =>
  participants(agreement).map(({ side, name }) => [DOCUMENT_ROWS[side], name]);

/** What there is to sign, as one name. */
export function documentKind(agreement: Agreement): string {
  const documents = signableDocuments(agreement);
  if (documents.length > 1) return 'Contrato de mutuo con pagaré mercantil';
  return documents[0] ? SAFEGUARDS[documents[0]].label : '';
}
