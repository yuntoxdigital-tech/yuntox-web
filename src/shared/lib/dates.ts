/** Calendar dates are "YYYY-MM-DD" strings and are computed in UTC, so daylight saving cannot shift them. */
export type IsoDate = string;

const DAY_IN_MS = 86_400_000;
const BUSINESS_TIME_ZONE = 'America/Mexico_City';

const dayFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthFormatter = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const toTime = (date: IsoDate): number => Date.parse(`${date}T00:00:00Z`);
const toIsoDate = (time: number): IsoDate => new Date(time).toISOString().slice(0, 10);

export const isIsoDate = (text: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toTime(text)) && toIsoDate(toTime(text)) === text;

/** Calendar day in Mexico City for an instant. */
export const businessDate = (instant: Date = new Date()): IsoDate =>
  instant.toLocaleDateString('en-CA', { timeZone: BUSINESS_TIME_ZONE });

/** Midnight in Mexico City, which has no daylight saving, as an instant. */
export const startOfDay = (date: IsoDate): string => `${date}T06:00:00.000Z`;

/** A "YYYY-MM-DD HH:MM:SS" wall time of Mexico City as an instant, or nothing if it is not one. */
export function businessInstant(moment: string): string | undefined {
  const [, date = '', time = ''] = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(moment) ?? [];
  if (!isIsoDate(date)) return undefined;
  const instant = new Date(`${date}T${time}-06:00`);
  return Number.isNaN(instant.getTime()) ? undefined : instant.toISOString();
}

export const addDays = (date: IsoDate, days: number): IsoDate => toIsoDate(toTime(date) + days * DAY_IN_MS);

export const daysBetween = (start: IsoDate, end: IsoDate): number =>
  (toTime(end) - toTime(start)) / DAY_IN_MS;

/** Keeps the day of month, clamped to the length of the target month. */
export function addMonths(date: IsoDate, months: number): IsoDate {
  const source = new Date(toTime(date));
  const year = source.getUTCFullYear();
  const month = source.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return toIsoDate(Date.UTC(year, month, Math.min(source.getUTCDate(), lastDay)));
}

/** Whole calendar months plus the elapsed fraction of the next one. */
export function monthsBetween(start: IsoDate, end: IsoDate): number {
  const from = new Date(toTime(start));
  const to = new Date(toTime(end));
  let whole = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (addMonths(start, whole) > end) whole -= 1;
  const anchor = addMonths(start, whole);
  return whole + daysBetween(anchor, end) / daysBetween(anchor, addMonths(start, whole + 1));
}

export const formatDate = (date: IsoDate): string => dayFormatter.format(toTime(date));

export const formatMonth = (date: IsoDate): string => monthFormatter.format(toTime(date));

const MOMENT = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: BUSINESS_TIME_ZONE,
});

/** "18 mar, 10:42 hrs", in Mexico City. */
export function formatMoment(instant: string): string {
  const part = Object.fromEntries(MOMENT.formatToParts(new Date(instant)).map((p) => [p.type, p.value]));
  return `${part.day} ${part.month?.replace('.', '')}, ${part.hour}:${part.minute} hrs`;
}

export function ageOn(birthDate: IsoDate, today: IsoDate): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}
