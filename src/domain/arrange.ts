// The one list on the home page: what to show, in what order, under which headings.
import { hasUpcomingDate, isLifetime, yearlyCents } from './subscriptions';
import type { Subscription } from './types';

export const ARRANGEMENTS = {
  renewal: 'Next renewal', price: 'Highest price', name: 'Name', account: 'Group by Gmail', card: 'Group by card', category: 'Group by category',
};
export type Arrangement = keyof typeof ARRANGEMENTS;
export interface Group { title: string; plans: Subscription[] }

const byName = (a: Subscription, b: Subscription) => a.name.localeCompare(b.name);
const byDate = (a: Subscription, b: Subscription) => a.nextRenewal.localeCompare(b.nextRenewal) || byName(a, b);

export function arrange(list: Subscription[], { by, query, category }: { by: Arrangement; query: string; category: string }): Group[] {
  const text = query.trim().toLowerCase();
  const shown = list
    .filter((s) => [s.name, s.account, s.card].some((v) => v?.toLowerCase().includes(text)))
    .filter((s) => !category || s.category === category);
  let groups: Group[];
  if (by === 'account' || by === 'card' || by === 'category') {
    const heading = (s: Subscription) => (by === 'card' ? s.card && `Card ending in ${s.card}` : s[by]) || '';
    const found = new Map<string, Group>();
    for (const s of [...shown].sort(byDate)) {
      // The same address typed with different capitals is still one account.
      const key = heading(s).toLowerCase();
      if (!found.has(key)) found.set(key, { title: heading(s) || (by === 'card' ? 'No card added' : 'No Gmail added'), plans: [] });
      found.get(key)!.plans.push(s);
    }
    // Plans still missing the detail go last.
    groups = [...found].sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b))).map(([, g]) => g);
  } else {
    const order = by === 'name' ? byName : by === 'price' ? (a: Subscription, b: Subscription) => yearlyCents(b) - yearlyCents(a) || b.priceCents - a.priceCents || byName(a, b) : byDate;
    const sorted = [...shown].sort(order);
    groups = [
      { title: '', plans: sorted.filter(hasUpcomingDate) },
      { title: 'Lifetime', plans: sorted.filter(isLifetime) },
      { title: 'Paused and cancelled', plans: sorted.filter((s) => !hasUpcomingDate(s) && !isLifetime(s)) },
    ];
  }
  return groups.filter((g) => g.plans.length);
}
