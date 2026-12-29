import { businessDate, formatDate } from '@/shared/lib/dates';
import { KeyValues } from '@/shared/ui/key-values';
import { documentKind, participants } from '../domain/party-names';
import type { Agreement } from '../domain/types';

/** What is signed, its date, who lends and who owes, above the document itself. */
export function DocumentSummary({ agreement }: { agreement: Agreement }) {
  const [lender, borrower] = participants(agreement);
  const prepared = agreement.events.findLast(({ type }) => type === 'prepareDocuments');
  const date = prepared ? businessDate(new Date(prepared.at)) : agreement.quote.terms.startDate;
  return (
    <KeyValues
      items={[
        ['Documento', documentKind(agreement)],
        ['Fecha', formatDate(date)],
        ['Acreedor', lender?.name],
        ['Deudor', borrower?.name],
      ]}
    />
  );
}
