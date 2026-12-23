'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useAgreements } from '@/features/agreements/data/agreement-queries';
import { describeEvent } from '@/features/agreements/domain/labels';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatDate } from '@/shared/lib/dates';

const PANEL_ID = 'notifications';
const MAX_ITEMS = 6;

export function Notifications() {
  const { data: agreements = [] } = useAgreements();
  const items = agreements
    .flatMap(({ folio, quote, events, isExample }) =>
      isExample ? [] : events.map((event) => ({ folio, name: quote.terms.name, event })),
    )
    .sort((first, second) => second.event.at.localeCompare(first.event.at))
    .slice(0, MAX_ITEMS);

  return (
    <>
      <button
        type="button"
        popoverTarget={PANEL_ID}
        aria-label={items.length ? `Actividad reciente: ${items.length} avisos` : 'Actividad reciente'}
        className="relative grid size-11 place-items-center rounded-control text-muted hover:bg-field"
      >
        <Bell aria-hidden className="size-5" />
        {items.length ? <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-accent" /> : null}
      </button>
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
                  <span className="block font-bold">{describeEvent(event)}</span>
                  <span className="text-muted">
                    {name} · {formatDate(businessDate(new Date(event.at)))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">Aquí verás los avisos de tus acuerdos.</p>
        )}
      </div>
    </>
  );
}
