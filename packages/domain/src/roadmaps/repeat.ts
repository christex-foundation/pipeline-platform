export type Repeat = 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
const MONTHS: Record<Repeat, number> = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 };
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
export const startOfDay = (d: Date) => utc(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

/** The same day one period later. A day the month doesn't have (the 31st) becomes its last day. */
export function nextDue(due: Date, repeat: Repeat): Date {
  const m = due.getUTCMonth() + MONTHS[repeat];
  const last = utc(due.getUTCFullYear(), m + 1, 0).getUTCDate();
  return utc(due.getUTCFullYear(), m, Math.min(due.getUTCDate(), last));
}

/**
 * The first due date on or after today for a playbook entry's rule: a day of the month (1-28) and, for quarterly
 * and yearly, the month the cycle starts in (1-12, January when left out).
 */
export function firstDue(repeat: Repeat, day: number, month: number | null, today: Date): Date {
  const from = startOfDay(today);
  let due =
    repeat === 'MONTHLY'
      ? utc(from.getUTCFullYear(), from.getUTCMonth(), day)
      : utc(from.getUTCFullYear() - 1, (month ?? 1) - 1, day);
  while (due < from) due = nextDue(due, repeat);
  return due;
}
