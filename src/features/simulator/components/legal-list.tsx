import { Gavel, BookOpen, Scale } from 'lucide-react';
import { formatDate } from '@/shared/lib/dates';
import { REFERENCES } from '../data/references';
import { SourceLink } from './source-link';

/** Generic drawings by position: never the logo of an institution. */
const ICONS = [BookOpen, Scale, Gavel];

export const LegalList = () => (
  <ul className="my-4 space-y-3">
    {REFERENCES.legal.items.map(({ source, title, summary, url, checkedOn }, index) => {
      const Icon = ICONS[index % ICONS.length] ?? Scale;
      return (
        <li
          key={url}
          className="@container rounded-control border border-l-4 border-line border-l-primary p-[min(1rem,3vw)]"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-control bg-field text-primary @max-[16rem]:hidden">
              <Icon aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 flex-1 wrap-anywhere">
              <p className="text-xs font-semibold text-muted">
                {source}. Consultada el {formatDate(checkedOn)}.
              </p>
              <p className="mt-1 font-semibold">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{summary}</p>
              <SourceLink href={url} label="Abrir enlace" about={title} />
            </div>
          </div>
        </li>
      );
    })}
  </ul>
);
