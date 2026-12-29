import { addDays, businessDate, type IsoDate } from '@/shared/lib/dates';
import type { Notice } from './notices';

function dayLabel(day: IsoDate, today: IsoDate): string {
  if (day === today) return 'today';
  return day === addDays(today, -1) ? 'yesterday' : day;
}

export function groupByDay(notices: readonly Notice[], today: IsoDate): [string, Notice[]][] {
  const groups = new Map<string, Notice[]>();
  for (const notice of notices) {
    const label = dayLabel(businessDate(new Date(notice.at)), today);
    groups.set(label, [...(groups.get(label) ?? []), notice]);
  }
  return [...groups];
}
