import {
  Ban,
  CircleCheck,
  Clock,
  FileCheck,
  FileUp,
  FileX,
  Hourglass,
  PencilLine,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { classNames } from '@/shared/lib/class-names';
import { businessDate, formatDate } from '@/shared/lib/dates';
import { noticeText, type Notice, type NoticeKind } from '../domain/notices';

const LOOKS: Record<NoticeKind, [LucideIcon, string]> = {
  accepted: [CircleCheck, 'bg-success-soft text-success'],
  adjustments: [PencilLine, 'bg-accent-soft text-accent-strong'],
  declined: [XCircle, 'bg-field text-muted'],
  cancelled: [Ban, 'bg-field text-muted'],
  expiring: [Clock, 'bg-accent-soft text-accent-strong'],
  expired: [Hourglass, 'bg-field text-muted'],
  uploaded: [FileUp, 'bg-info-soft text-info'],
  rejected: [FileX, 'bg-danger-soft text-danger'],
  complete: [FileCheck, 'bg-success-soft text-success'],
  withdrawn: [FileX, 'bg-accent-soft text-accent-strong'],
  paid: [CircleCheck, 'bg-success-soft text-success'],
  unpaid: [Ban, 'bg-field text-muted'],
  newVersion: [PencilLine, 'bg-info-soft text-info'],
  guarantorAccepted: [CircleCheck, 'bg-success-soft text-success'],
  guarantorDeclined: [XCircle, 'bg-accent-soft text-accent-strong'],
  guarantorSigned: [FileCheck, 'bg-success-soft text-success'],
  guarantorTurn: [PencilLine, 'bg-info-soft text-info'],
  guarantorCancelled: [Ban, 'bg-field text-muted'],
  late: [Clock, 'bg-accent-soft text-accent-strong'],
  reviewGuarantor: [FileCheck, 'bg-info-soft text-info'],
  missingDocuments: [FileUp, 'bg-accent-soft text-accent-strong'],
  yourTurn: [PencilLine, 'bg-info-soft text-info'],
  formalized: [FileCheck, 'bg-success-soft text-success'],
  moneyReceived: [CircleCheck, 'bg-success-soft text-success'],
};

const TIME = new Intl.DateTimeFormat('es-MX', { timeStyle: 'short', timeZone: 'America/Mexico_City' });

interface NoticeItemProps {
  notice: Notice;
  href: Route;
  /** The ones of the last two days are under a heading that already says their date. */
  isRecent: boolean;
  onOpen: () => void;
}

export function NoticeItem({ notice, href, isRecent, onOpen }: NoticeItemProps) {
  const { at, isRead, folio, name, kind } = notice;
  const [Icon, color] = LOOKS[kind];
  const { title, body } = noticeText(notice);
  return (
    <li>
      <Link
        href={href}
        onClick={onOpen}
        className={classNames(
          '@container flex items-start gap-3 rounded-card border border-l-4 bg-white p-[min(1rem,3vw)] shadow-card transition-colors hover:bg-field',
          isRead ? 'border-line' : 'border-line border-l-primary',
        )}
      >
        <span
          aria-hidden
          className={classNames(
            'grid size-10 shrink-0 place-items-center rounded-control @max-[18rem]:hidden',
            color,
          )}
        >
          <Icon className="size-5" />
        </span>
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span className="flex flex-wrap items-start justify-between gap-x-3">
            <span className={classNames('text-sm', isRead ? 'font-semibold' : 'font-extrabold')}>
              {title}
            </span>
            <span className="text-xs text-muted">
              {isRecent ? TIME.format(new Date(at)) : formatDate(businessDate(new Date(at)))}
            </span>
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-muted">{body}</span>
          <span className="mt-2 flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
            <span>{name}</span>
            <span>Folio {folio}</span>
            {isRead ? null : <span className="text-primary">Sin leer</span>}
          </span>
        </span>
      </Link>
    </li>
  );
}
