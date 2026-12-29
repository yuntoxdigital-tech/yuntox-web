import { signableDocuments } from '../domain/rules';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement } from '../domain/types';

const WORDS: Partial<Record<SafeguardId, string>> = {
  loanContract: 'del contrato de mutuo',
  promissoryNote: 'del pagaré mercantil',
};

/** The acceptance box, with the documents that the agreement has. */
export const guarantorAcceptance = (agreement: Agreement): string =>
  `Acepto los términos ${signableDocuments(agreement)
    .map((id) => WORDS[id])
    .join(' y ')}, y certifico la autenticidad de mi firma`;
