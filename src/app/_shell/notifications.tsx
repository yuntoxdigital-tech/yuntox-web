'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useAgreements } from '@/features/agreements/data/agreement-queries';
import { describeEvent } from '@/features/agreements/domain/labels';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { IconButton } from '@/shared/ui/icon-button';

const PANEL_ID = 'notifications';
const MAX_ITEMS = 6;

export function Notifications() {
  const { data: agreements = [], isLoadingError } = useAgreements();
  const items = agreements
    .flatMap(({ folio, quote, events, isExample }) =>
      isExample ? [] : events.map((event) => ({ folio, name: quote.terms.name, event })),
    )
    .sort((first, second) => second.event.at.localeCompare(first.event.at))
    .slice(0, MAX_ITEMS);

  return (
    <>
      <IconButton
        icon={Bell}
        label={items.length ? `Actividad reciente: ${items.length} avisos` : 'Actividad reciente'}
        popoverTarget={PANEL_ID}
      >
        {items.length ? <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-accent" /> : null}
      </IconButton>
      <div
        id={PANEL_ID}
        popover="auto"
        className="fixed inset-auto top-16 right-4 m-0 max-h-[70dvh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-card border border-line bg-white p-5 shadow-raised"
      >
        <h2 className="font-extrabold">Actividad reciente</h2>
        {items.length ? (
          <ul className="mt-2 divide-y divide-line">
            {items.map(({ folio, name, event }) => (
              <li key={`${folio}-${event.at}-${event.type}`}>
                <Link href={ROUTES.agreement(folio)} className="block py-3 text-sm hover:text-primary">
                  <span className="block font-semibold">{describeEvent(event)}</span>
                  <span className="text-muted">
                    {name} · {formatDate(businessDate(new Date(event.at)))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">
            {isLoadingError ? 'No pudimos cargar tus avisos.' : 'Aquí verás los avisos de tus acuerdos.'}
          </p>
        )}
      </div>
    </>
  );
}
