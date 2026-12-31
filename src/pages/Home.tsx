import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ServiceTile, STATUS_LABEL } from '../components/ui';
import { formatDate, formatShort, relativeDays } from '../domain/dates';
import { formatCents } from '../domain/money';
import { arrange, ARRANGEMENTS, type Arrangement } from '../domain/arrange';
import { CYCLES, dueWithin, hasUpcomingDate, isLifetime, reminderDue, totals } from '../domain/subscriptions';
import type { Subscription } from '../domain/types';
import { useStore } from '../state/store';

interface View { query: string; category: string; by: Arrangement }
const read = (params: URLSearchParams): View => ({
  query: params.get('q') ?? '',
  category: params.get('category') ?? '',
  by: (Object.keys(ARRANGEMENTS).find((k) => k === params.get('by')) ?? 'renewal') as Arrangement,
});

export function Home() {
  const { list, today, open } = useStore();
  // Search and order are copied to the address bar, so "Back" from a plan keeps them. They are
  // held here first because the address updates a moment later, which would drop fast typing.
  const [params, setParams] = useSearchParams();
  const address = params.toString();
  const written = useRef(address);
  const [view, setView] = useState(() => read(params));
  useEffect(() => {
    if (address === written.current) return;
    written.current = address;
    setView(read(params));
  }, [address]);
  const show = (changes: Partial<View>) => {
    const next = { ...view, ...changes };
    setView(next);
    const query = new URLSearchParams();
    if (next.query) query.set('q', next.query);
    if (next.category) query.set('category', next.category);
    if (next.by !== 'renewal') query.set('by', next.by);
    written.current = query.toString();
    setParams(query, { replace: true });
  };
  const { query, category, by } = view;

  if (!list.length) {
    return (
      <section className="empty">
        <h1>Add your first subscription</h1>
        <p>Have your bank or card statement handy. You need the price and the next billing date.</p>
        <button type="button" className="button" onClick={() => open({ kind: 'pick' })}>Add subscription</button>
      </section>
    );
  }

  const t = totals(list);
  const next = dueWithin(list, today, 3650)[0];
  const groups = arrange(list, { by, query, category });

  return (
    <>
      <header className="page-header">
        <div>
          <h1>{formatCents(t.monthlyCents)} a month</h1>
          <p className="muted">
            {formatCents(t.yearlyCents)} a year.
            {next && <> <Link to={`/subscriptions/${next.id}`} className="inline-link">{next.name}</Link> {next.status === 'trial' ? 'starts charging' : 'renews'} next, {relativeDays(today, next.nextRenewal).toLowerCase()}.</>}
          </p>
        </div>
        <button type="button" className="button" onClick={() => open({ kind: 'pick' })}><Plus size={20} aria-hidden="true" /> Add</button>
      </header>

      <div className="finder">
        <label className="grow"><span className="sr-only">Search subscriptions</span><input type="search" value={query} placeholder="Search name, Gmail or card" onChange={(e) => show({ query: e.target.value })} /></label>
        <label><span className="sr-only">Arrange by</span>
          <select value={by} onChange={(e) => show({ by: e.target.value as Arrangement })}>
            {Object.entries(ARRANGEMENTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {category && <button type="button" className="button secondary start" onClick={() => show({ category: '' })} aria-label={`Stop showing only ${category}`}>{category} <X size={16} aria-hidden="true" /></button>}

      {groups.map((g) => (
        <section key={g.title} className="group">
          {g.title && <h2>{g.title}</h2>}
          <ul>{g.plans.map((s) => <li key={s.id}><Row s={s} today={today} showCard={by === 'account'} /></li>)}</ul>
        </section>
      ))}
      <div role="status" className="plain-status">
        {!groups.length && (
          <div className="empty">
            <h2>No matches</h2>
            <button type="button" className="button secondary" onClick={() => show({ query: '', category: '' })}>Show everything</button>
          </div>
        )}
      </div>
    </>
  );
}

function Row({ s, today, showCard }: { s: Subscription; today: string; showCard: boolean }) {
  const live = hasUpcomingDate(s);
  const soon = reminderDue(s, today);
  const sameYear = s.nextRenewal.slice(0, 4) === today.slice(0, 4);
  // Within a year a month and day are enough; anything later needs its year.
  const date = sameYear || s.nextRenewal.slice(0, 7) < `${Number(today.slice(0, 4)) + 1}${today.slice(4, 7)}` ? formatShort(s.nextRenewal) : formatDate(s.nextRenewal);
  return (
    <Link to={`/subscriptions/${s.id}`} className="plan">
      <ServiceTile name={s.name} />
      <span className="plan-name"><strong>{s.name}</strong>{(s.account || s.card) && <span className="muted">{s.account && !showCard ? <>{s.account.split('@')[0]}<wbr />@{s.account.split('@')[1]}</> : s.card && `Card ${s.card}`}</span>}</span>
      <span className={`plan-date${soon ? ' soon' : ''}`}>{live ? <>{s.status === 'trial' && 'Trial ends '}{soon ? relativeDays(today, s.nextRenewal) : date}</> : isLifetime(s) ? '' : STATUS_LABEL[s.status]}</span>
      <span className="plan-price"><strong>{s.priceCents ? formatCents(s.priceCents) : 'Free'}</strong><span className="muted">{isLifetime(s) ? (s.priceCents ? 'paid once' : '') : `per ${CYCLES[s.cycle].per}`}</span></span>
    </Link>
  );
}
