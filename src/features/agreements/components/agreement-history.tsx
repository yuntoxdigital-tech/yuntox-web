import { businessDate, formatDate } from '@/shared/lib/dates';
import { Card } from '@/shared/ui/card';
import { actorLabel, describeEvent, partyLabel, visibleEvents } from '../domain/labels';
import { counterpartName } from '../domain/rules';
import { viewOf } from '../domain/stage';
import type { Agreement } from '../domain/types';
import { VersionEntry } from './version-entry';

const dayOf = (instant: string): string => formatDate(businessDate(new Date(instant)));

interface Entry {
  key: string;
  title: string;
  /** Who did it and when. */
  detail: string;
}

/** Every change with who made it and its date, the latest first. */
function logOf(agreement: Agreement): Entry[] {
  const { createdAt, closingReason } = agreement;
  const events = visibleEvents(agreement).map((event, index) => ({
    key: `${event.at}-${index}`,
    title: describeEvent(event, agreement),
    detail: `${actorLabel(event, agreement)} · ${dayOf(event.at)}`,
  }));
  // Nobody acted when it ran out of time, so no event says it.
  const expired =
    closingReason === 'expired'
      ? [{ key: 'expired', title: viewOf(agreement, businessDate()).line, detail: 'YUNTOX' }]
      : [];
  const created = {
    key: 'created',
    title: 'Acuerdo creado',
    detail: `${partyLabel('creator', agreement)} · ${dayOf(createdAt)}`,
  };
  return [...expired, ...events.toReversed(), created];
}

export function AgreementHistory({ agreement }: { agreement: Agreement }) {
  const { revisions, version, createdAt } = agreement;
  // A version dates from when the one before it was replaced.
  const dateOf = (index: number) => dayOf(revisions[index - 1]?.replacedAt ?? createdAt);
  // Who was invited reads the other person, not the name that was written for them.
  const named = ({ counterpartyName }: Pick<Agreement, 'counterpartyName'>) => ({
    counterpartyName: counterpartName({ ...agreement, counterpartyName }),
  });
  return (
    <Card title="Historial" description={`Versión actual: ${version}.`}>
      <ul className="mb-5 space-y-3">
        <VersionEntry {...agreement} {...named(agreement)} date={dateOf(revisions.length)} />
        {revisions
          .map((revision, index) => (
            <VersionEntry key={revision.version} {...revision} {...named(revision)} date={dateOf(index)} />
          ))
          .toReversed()}
      </ul>
      <ol className="space-y-4 border-l-2 border-violet pl-[min(1.25rem,4vw)] text-sm">
        {logOf(agreement).map(({ key, title, detail }) => (
          <li key={key}>
            <p className="font-semibold">{title}</p>
            <p className="wrap-anywhere text-muted">{detail}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
