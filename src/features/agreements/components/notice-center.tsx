'use client';

import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { ROUTES } from '@/shared/config/routes';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { ButtonLink } from '@/shared/ui/button-link';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useAgreements } from '../data/agreement-queries';
import { useMarkRead, useNotices } from '../data/notice-queries';
import { filterNotices, groupByDay, NOTICE_FILTERS, type Notice, type NoticeFilter } from '../domain/notices';
import { resultOf } from '../domain/stage';
import { NoticeItem } from './notice-item';

const DAY_TITLES: Readonly<Record<string, string>> = { today: 'Hoy', yesterday: 'Ayer' };

export function NoticeCenter() {
  const query = useNotices();
  const { data: agreements = [] } = useAgreements();
  const { mutate: markRead } = useMarkRead();
  const [filter, setFilter] = useState<NoticeFilter>('all');
  const today = businessDate();

  /** The result screen while there is one to tell; otherwise the agreement as it is now. */
  const targetOf = ({ folio, kind }: Notice) => {
    const agreement = agreements.find((candidate) => candidate.folio === folio);
    if (kind === 'uploaded' || kind === 'rejected' || kind === 'missingDocuments') return ROUTES.files(folio);
    if (kind === 'complete' || kind === 'late' || kind === 'reviewGuarantor') return ROUTES.agreement(folio);
    return kind !== 'expiring' && agreement && resultOf(agreement, today)
      ? ROUTES.result(folio)
      : ROUTES.agreement(folio);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Avisos" description="Lo que pasa con tus acuerdos." />
      <QueryState query={query}>
        {(notices) => {
          const unread = notices.filter(({ isRead }) => !isRead);
          const shown = filterNotices(notices, filter);
          if (!notices.length)
            return (
              <EmptyState
                icon={Bell}
                title="No tienes avisos"
                description="Aquí verás las respuestas a tus propuestas y solicitudes, y cuándo están por vencer."
                action={<ButtonLink href={ROUTES.agreements}>Explorar mis acuerdos</ButtonLink>}
              />
            );
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 *:max-w-full *:min-w-0">
                <ChoiceGroup
                  isScrollable
                  legend="Mostrar"
                  isLegendHidden
                  variant="filter"
                  options={NOTICE_FILTERS}
                  selected={filter}
                  onChange={(event) => setFilter(event.target.value as NoticeFilter)}
                />
                {/* A ghost button: its text lines up with the edges, not its padding. */}
                <span className="-mx-[min(1.25rem,6vw)]">
                  <Button
                    variant="ghost"
                    icon={CheckCheck}
                    disabled={!unread.length}
                    onClick={() => markRead(unread.map(({ id }) => id))}
                  >
                    Marcar todos como leídos
                  </Button>
                </span>
              </div>
              <p role="status" className="text-sm text-muted">
                {unread.length === 1 ? '1 aviso sin leer' : `${unread.length} avisos sin leer`}
              </p>
              {groupByDay(shown, today).map(([day, group]) => (
                <section key={day} aria-label={DAY_TITLES[day] ?? formatDate(day)}>
                  <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                    {DAY_TITLES[day] ?? formatDate(day)}
                  </h2>
                  <ul className="space-y-2">
                    {group.map((notice) => (
                      <NoticeItem
                        key={notice.id}
                        notice={notice}
                        href={targetOf(notice)}
                        isRecent={day in DAY_TITLES}
                        onOpen={() => markRead([notice.id])}
                      />
                    ))}
                  </ul>
                </section>
              ))}
              {shown.length ? null : (
                <EmptyState
                  title={filter === 'unread' ? 'No tienes avisos sin leer' : 'No hay avisos de este tipo'}
                  description="Los demás siguen en la lista completa."
                  action={
                    <Button variant="secondary" onClick={() => setFilter('all')}>
                      Ver todos
                    </Button>
                  }
                />
              )}
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
