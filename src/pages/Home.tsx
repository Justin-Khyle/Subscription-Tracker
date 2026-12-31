import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { blockColor } from '../components/ui';
import { formatDate, formatShort, relativeDays } from '../domain/dates';
import { formatCents } from '../domain/money';
import { arrange, ARRANGEMENTS, type Arrangement, type Group } from '../domain/arrange';
import { CYCLES, dueWithin, isLifetime, reminderDue, totals } from '../domain/subscriptions';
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
  const shown = arrange(list, { by, query, category });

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

      {shown.columns.length > 0 && (
        <div className="blocks">
          {shown.columns.map((g, i) => (
            <section key={g.title}>
              <div className={`block ${g.missing ? 'outline' : ''}`} style={{ background: g.missing ? undefined : blockColor(i) }}>
                <h2><Address text={g.title} /></h2>
                <p><strong className="amount">{formatCents(g.cents)}</strong>{caption(g, by)}</p>
              </div>
              <Plans plans={g.plans} today={today} />
            </section>
          ))}
        </div>
      )}
      {shown.list.length > 0 && <Plans plans={shown.list} today={today} />}
      <Strip title="Lifetime" plans={shown.lifetime} />
      <Strip title="Paused or cancelled" plans={shown.stopped} />
      <div role="status" className="plain-status">
        {!shown.columns.length && !shown.list.length && !shown.lifetime.length && !shown.stopped.length && (
          <div className="empty">
            <h2>No matches</h2>
            <button type="button" className="button secondary" onClick={() => show({ query: '', category: '' })}>Show everything</button>
          </div>
        )}
      </div>
    </>
  );
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
function caption(g: Group, by: Arrangement) {
  if (by === 'renewal') return count(g.plans.length, 'renewal');
  const billed = g.plans.filter((s) => !isLifetime(s)).length;
  return billed ? `a year for ${count(billed, 'plan')}` : 'Lifetime only';
}

/** Lets a long address wrap before the @ instead of in the middle of a word. */
function Address({ text }: { text: string }) {
  const at = text.indexOf('@');
  return at < 0 ? text : <>{text.slice(0, at)}<wbr />{text.slice(at)}</>;
}

function Plans({ plans, today }: { plans: Subscription[]; today: string }) {
  return (
    <ul>
      {plans.map((s) => {
        const soon = reminderDue(s, today);
        // Within a year a month and day are enough; anything later needs its year.
        const near = s.nextRenewal.slice(0, 7) < `${Number(today.slice(0, 4)) + 1}${today.slice(4, 7)}`;
        return (
          <li key={s.id}>
            <Link to={`/subscriptions/${s.id}`} className="plan">
              <span><strong>{s.name}</strong><span className={soon ? 'soon' : 'muted'}>{isLifetime(s) ? 'Lifetime' : `${s.status === 'trial' ? 'Trial ends ' : ''}${soon ? relativeDays(today, s.nextRenewal) : near ? formatShort(s.nextRenewal) : formatDate(s.nextRenewal)}`}</span></span>
              <span className="plan-price"><strong>{s.priceCents ? formatCents(s.priceCents) : 'Free'}</strong>{!isLifetime(s) && s.cycle !== 'yearly' && <span className="muted">per {CYCLES[s.cycle].per}</span>}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const Strip = ({ title, plans }: { title: string; plans: Subscription[] }) => plans.length > 0 && (
  <section className="strip">
    <h2>{title}</h2>
    <ul>{plans.map((s) => <li key={s.id}><Link to={`/subscriptions/${s.id}`}>{s.name}</Link></li>)}</ul>
  </section>
);
