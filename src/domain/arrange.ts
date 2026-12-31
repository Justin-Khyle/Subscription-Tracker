// The one list on the home page: what to show, in what order, under which headings.
import { formatMonthShort } from './dates';
import { hasUpcomingDate, isLifetime, yearlyCents } from './subscriptions';
import type { Subscription } from './types';

export const ARRANGEMENTS = {
  renewal: 'By renewal date', category: 'By category', account: 'By Gmail', card: 'By card', price: 'Highest price', name: 'A to Z',
};
export type Arrangement = keyof typeof ARRANGEMENTS;
/** cents: what the listed renewals charge, or for other groupings what the group costs a year. */
export interface Group { title: string; plans: Subscription[]; cents: number; /** The plans that have no Gmail or card filled in. */ missing?: boolean }
/** Columns are drawn side by side. Lifetime and stopped plans sit apart unless a grouping claims them. */
export interface Arranged { columns: Group[]; list: Subscription[]; lifetime: Subscription[]; stopped: Subscription[] }

const byName = (a: Subscription, b: Subscription) => a.name.localeCompare(b.name);
const byDate = (a: Subscription, b: Subscription) => a.nextRenewal.localeCompare(b.nextRenewal) || byName(a, b);
const sum = (plans: Subscription[], of: (s: Subscription) => number) => plans.reduce((total, s) => total + of(s), 0);

/** "2027-05-26" falls in "Apr to Jun 2027". */
function quarter(iso: string) {
  const first = Math.floor((Number(iso.slice(5, 7)) - 1) / 3) * 3 + 1;
  const month = (n: number) => formatMonthShort(`2000-${String(n).padStart(2, '0')}-01`);
  return { key: `${iso.slice(0, 4)}-${String(first).padStart(2, '0')}`, title: `${month(first)} to ${month(first + 2)} ${iso.slice(0, 4)}` };
}

export function arrange(all: Subscription[], { by, query, category }: { by: Arrangement; query: string; category: string }): Arranged {
  const text = query.trim().toLowerCase();
  const shown = all
    .filter((s) => [s.name, s.account, s.card].some((v) => v?.toLowerCase().includes(text)))
    .filter((s) => !category || s.category === category)
    .sort(byDate);
  const live = shown.filter(hasUpcomingDate);
  const stopped = shown.filter((s) => !hasUpcomingDate(s) && !isLifetime(s));
  const lifetime = shown.filter(isLifetime);
  if (by === 'price') return { columns: [], list: live.sort((a, b) => yearlyCents(b) - yearlyCents(a) || byName(a, b)), lifetime, stopped };
  if (by === 'name') return { columns: [], list: live.sort(byName), lifetime, stopped };

  const found = new Map<string, { title: string; plans: Subscription[] }>();
  const put = (s: Subscription, key: string, title: string) => {
    if (!found.has(key)) found.set(key, { title, plans: [] });
    found.get(key)!.plans.push(s);
  };
  if (by === 'renewal') {
    for (const s of live) put(s, quarter(s.nextRenewal).key, quarter(s.nextRenewal).title);
    const columns = [...found].sort(([a], [b]) => a.localeCompare(b)).map(([, g]) => ({ ...g, cents: sum(g.plans, (s) => s.priceCents) }));
    return { columns, list: [], lifetime, stopped };
  }
  for (const s of [...live, ...lifetime]) {
    const value = s[by] ?? '';
    // The same address typed with different capitals is still one account.
    put(s, value.toLowerCase(), !value ? (by === 'card' ? 'No card added' : 'No Gmail added') : by === 'card' ? `Card ${value}` : value);
  }
  // Biggest spending first; plans still missing the detail go last.
  const columns = [...found]
    .map(([key, g]) => ({ key, ...g, cents: sum(g.plans, yearlyCents) }))
    .sort((a, b) => Number(a.key === '') - Number(b.key === '') || b.cents - a.cents || a.title.localeCompare(b.title))
    .map(({ key, ...g }) => ({ ...g, missing: key === '' }));
  return { columns, list: [], lifetime: [], stopped };
}
