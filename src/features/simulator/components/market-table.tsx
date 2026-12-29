import { CreditCard, Handshake, Landmark } from 'lucide-react';
import { formatDate } from '@/shared/lib/dates';
import { REFERENCES } from '../data/references';
import { SourceLink } from './source-link';

/** By position: card, bank and people. */
const ICONS = [CreditCard, Landmark, Handshake];

/** With very large text each rate goes under its source, instead of being cut at the side. */
export const MarketTable = () => (
  <div className="@container">
    <table className="my-4 w-full text-left text-sm">
      <caption className="sr-only">Tasas anuales de referencia</caption>
      <thead className="border-b border-line text-xs text-muted @max-[14rem]:sr-only">
        <tr>
          <th scope="col" className="py-2 pr-3">
            Tipo y fuente
          </th>
          <th scope="col" className="py-2 text-right">
            Tasa anual
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {REFERENCES.market.items.map(({ source, title, rate, summary, url, compare, checkedOn }, index) => {
          const Icon = ICONS[index % ICONS.length] ?? Landmark;
          return (
            <tr key={title} className="align-top @max-[14rem]:flex @max-[14rem]:flex-col">
              <th scope="row" className="py-3 pr-3 font-normal wrap-anywhere @max-[14rem]:pr-0">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="grid size-8 shrink-0 place-items-center rounded-control bg-field text-primary">
                    <Icon aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0">{title}</span>
                </span>
                <span className="mt-1 block text-xs text-muted">
                  {source}. Consultada el {formatDate(checkedOn)}.
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{summary}</span>
                <span className="flex flex-wrap gap-x-4">
                  {url ? <SourceLink href={url} label="Abrir fuente" about={title} /> : null}
                  {compare ? <SourceLink href={compare.url} label={compare.label} about={title} /> : null}
                </span>
              </th>
              <td className="py-3 text-right font-extrabold text-primary tabular-nums @max-[14rem]:pt-0 @max-[14rem]:text-left">
                {rate}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
