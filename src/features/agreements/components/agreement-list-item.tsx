import {
  Ban,
  CalendarClock,
  ChevronRight,
  Clock,
  CircleCheck,
  FileText,
  Hourglass,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { capitalize } from '@/shared/lib/capitalize';
import { ROUTES } from '@/shared/config/routes';
import { describeFrequency, describePayments, displayName } from '@/shared/domain/loan';
import { businessDate } from '@/shared/lib/dates';
import { classNames } from '@/shared/lib/class-names';
import { formatMoney } from '@/shared/lib/money';
import { counterpartName, currentStatus, isClosed } from '../domain/rules';
import { listLine } from '../domain/list-line';
import { viewOf, type Stage } from '../domain/stage';
import type { Agreement } from '../domain/types';
import { StatusBadge } from './status-badge';

const LINE_ICONS: Record<Stage, LucideIcon> = {
  created: FileText,
  accepted: Clock,
  formalized: Hourglass,
  active: CalendarClock,
  late: TriangleAlert,
  settled: CircleCheck,
  cancelled: Ban,
};

export const AgreementListItem = ({ agreement }: { agreement: Agreement }) => {
  const { folio, quote, isExample } = agreement;
  const name = counterpartName(agreement);
  const today = businessDate();
  const status = currentStatus(agreement, today);
  const { stage } = viewOf(agreement, today);
  const line = listLine(agreement, today);
  const LineIcon = LINE_ICONS[stage];
  // Closed ones are dimmed with a softer color, never with transparency, so they stay legible.
  const dimmed = isClosed({ ...agreement, status });
  // Cancelled ones are also struck through. Their label says it too.
  const struck = stage === 'cancelled' && 'line-through';
  return (
    <li>
      <Link
        href={ROUTES.agreement(folio)}
        className={classNames(
          // Paddings give way, and the arrow goes, before a long word is cut with large text.
          '@container flex items-center gap-3 px-[min(1rem,2.5vw)] py-4 transition-colors hover:bg-field sm:px-5',
          dimmed && 'bg-canvas text-muted',
        )}
      >
        <span className="min-w-0 flex-1 space-y-2">
          <span className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <span className={classNames('min-w-0 font-extrabold wrap-anywhere', struck)}>
              {displayName(quote.terms)}
            </span>
            <StatusBadge status={status} />
          </span>
          <span className="block text-sm wrap-anywhere text-muted">
            {capitalize(name)} · {folio}
            {isExample ? ' · Ejemplo ficticio' : ''}
          </span>
          <span className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <span
              className={classNames(
                'flex min-w-0 flex-1 basis-40 items-start gap-1.5 text-sm',
                status === 'late' ? 'font-semibold text-accent-strong' : 'text-muted',
              )}
            >
              <LineIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span className="min-w-0 wrap-anywhere">{line}</span>
            </span>
            <span className="ml-auto text-right">
              <span
                className={classNames('block text-lg font-extrabold whitespace-nowrap tabular-nums', struck)}
              >
                {formatMoney(quote.terms.principalCents)}
              </span>
              <span className="hidden text-sm text-muted sm:block">
                {describePayments(quote.terms)} · {describeFrequency(quote.terms)}
              </span>
            </span>
          </span>
        </span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted @max-[18rem]:hidden" />
      </Link>
    </li>
  );
};
