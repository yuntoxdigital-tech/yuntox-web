import { counterpartName } from './rules';
import type { Agreement } from './types';

/** People often type without accents. */
const simplify = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-MX');

export function matchesSearch(agreement: Agreement, search: string): boolean {
  const query = simplify(search.trim());
  const haystack = [agreement.quote.terms.name, counterpartName(agreement), agreement.folio];
  return haystack.some((text) => simplify(text).includes(query));
}
