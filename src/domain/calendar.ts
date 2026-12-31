// Turns a subscription into the repeating Google Calendar event that carries its reminder.
// Pure: this file only describes the event. state/calendarSync.ts sends it.
import { addDays, dayOfMonth } from './dates';
import { formatCents } from './money';
import { CYCLES, hasUpcomingDate, nextDate } from './subscriptions';
import type { Subscription } from './types';

export const wantsEvent = (s: Subscription, enabled: boolean) => enabled && hasUpcomingDate(s) && s.reminderOn;

const keyOf = (s: Subscription) => [s.name, s.priceCents, s.cycle, s.reminderDays].join('|');

export const linkFor = (s: Subscription, eventId: string) => ({ eventId, start: s.nextRenewal, key: keyOf(s) });

/** Whether the next renewal is one of the dates the existing event already repeats on. */
function onSeries(s: Subscription, start: string) {
  let date = start;
  while (date < s.nextRenewal) date = nextDate(s, date);
  return date === s.nextRenewal;
}

/** True when the calendar matches the tracker and nothing needs to be sent. */
export function inSync(s: Subscription, enabled: boolean) {
  if (!wantsEvent(s, enabled)) return !s.calendar;
  return Boolean(s.calendar && s.calendar.key === keyOf(s) && onSeries(s, s.calendar.start));
}

export function recurrence(s: Subscription): string {
  const { months } = CYCLES[s.cycle];
  if (!months) return 'RRULE:FREQ=WEEKLY';
  const rule = `RRULE:FREQ=MONTHLY;INTERVAL=${months}`;
  const day = Math.max(s.billingDay, dayOfMonth(s.nextRenewal));
  if (day <= 28) return `${rule};BYMONTHDAY=${day}`;
  // A plan billed on the 31st bills on the last day of shorter months. A plain monthly rule
  // would skip those months, so list the candidate days and take the latest that exists.
  const days = Array.from({ length: day - 27 }, (_, i) => 28 + i).join(',');
  return `${rule};BYMONTHDAY=${days};BYSETPOS=-1`;
}

export function eventFor(s: Subscription) {
  // All-day events start at midnight, so this lands at 9 AM on the chosen day.
  const minutes = s.reminderDays * 1440 - 540;
  return {
    summary: `${s.name}: ${formatCents(s.priceCents)} charge`,
    description: `Renews every ${CYCLES[s.cycle].per}. Added by your subscription tracker, which updates or removes this event when the plan changes.`,
    startTime: `${s.nextRenewal}T00:00:00`,
    endTime: `${addDays(s.nextRenewal, 1)}T00:00:00`,
    allDay: true,
    availability: 'AVAILABILITY_FREE',
    recurrenceData: [recurrence(s)],
    overrideReminders: [{ method: 'popup', minutes }, { method: 'email', minutes }],
  };
}
