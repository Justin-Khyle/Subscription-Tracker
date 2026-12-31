// What will actually be charged, month by month. Unlike the monthly average, this shows a
// yearly plan as one large charge in the month it lands.
import { addDays, addMonths } from './dates';
import { hasUpcomingDate, isBilling, monthlyCents, nextDate } from './subscriptions';
import type { Subscription } from './types';

export interface MonthCharge { id: string; name: string; date: string; amountCents: number; paid: boolean }
export interface Month { month: string; totalCents: number; charges: MonthCharge[] }

/** The current month (including what it already charged) and the ones after it. */
export function forecast(list: Subscription[], today: string, count = 12): Month[] {
  const first = `${today.slice(0, 7)}-01`;
  const end = addDays(addMonths(first, count, 1), -1);
  const months = Array.from({ length: count }, (_, i) => ({ month: addMonths(first, i, 1), charges: [] as MonthCharge[] }));
  const at = new Map(months.map((m) => [m.month.slice(0, 7), m.charges]));
  for (const s of list) {
    for (const c of s.history) at.get(c.date.slice(0, 7))?.push({ id: s.id, name: s.name, ...c, paid: true });
    if (!hasUpcomingDate(s)) continue;
    for (let date = s.nextRenewal; date <= end; date = nextDate(s, date)) {
      at.get(date.slice(0, 7))?.push({ id: s.id, name: s.name, date, amountCents: s.priceCents, paid: false });
    }
  }
  return months.map(({ month, charges }) => ({
    month,
    totalCents: charges.reduce((sum, c) => sum + c.amountCents, 0),
    charges: charges.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name)),
  }));
}

export function byCategory(list: Subscription[]) {
  const sums = new Map<string, { cents: number; count: number }>();
  for (const s of list.filter(isBilling)) {
    const now = sums.get(s.category) ?? { cents: 0, count: 0 };
    sums.set(s.category, { cents: now.cents + monthlyCents(s), count: now.count + 1 });
  }
  return [...sums].map(([category, v]) => ({ category, ...v })).sort((a, b) => b.cents - a.cents);
}

/** A round number at or above the largest bar, so the axis reads cleanly. */
export function axisTop(maxCents: number) {
  if (maxCents <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(maxCents));
  return [1, 2, 4, 5, 6, 8, 10].map((n) => n * step).find((n) => n >= maxCents)!;
}
