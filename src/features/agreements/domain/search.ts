import type { Agreement } from './types';

export function matchesSearch(agreement: Agreement, search: string): boolean {
  const query = search.trim().toLocaleLowerCase('es-MX');
  const haystack = [agreement.quote.terms.name, agreement.counterpartyName, agreement.folio];
  return haystack.some((text) => text.toLocaleLowerCase('es-MX').includes(query));
}
