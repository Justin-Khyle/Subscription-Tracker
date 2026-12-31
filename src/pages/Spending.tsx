import { useState } from 'react';
import { Link } from 'react-router';
import { Budget } from '../components/Budget';
import { blockColor, ServiceTile } from '../components/ui';
import { formatDate, formatMonth, formatShort } from '../domain/dates';
import { axisTop, byCategory, forecast } from '../domain/forecast';
import { formatCents } from '../domain/money';
import { useStore } from '../state/store';

const whole = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;

export function Spending() {
  const { list, today, budgetCents, open } = useStore();
  const [picked, setPicked] = useState('');
  const months = forecast(list, today);
  const total = months.reduce((sum, m) => sum + m.totalCents, 0);
  const categories = byCategory(list);
  const peak = months.reduce((a, b) => (b.totalCents > a.totalCents ? b : a));
  const shown = months.find((m) => m.month === picked) ?? months.find((m) => m.totalCents) ?? months[0];
  const top = axisTop(Math.max(peak.totalCents, budgetCents ?? 0));
  const uneven = months.some((m) => m.totalCents !== peak.totalCents);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Spending</h1>
          <p>What your plans will actually charge, month by month.</p>
        </div>
        <button type="button" className="button secondary" onClick={() => open({ kind: 'calendar' })}>Calendar</button>
      </header>

      {!total ? (
        <section className="card empty">
          <h2>Nothing to forecast yet</h2>
          <p>Add an active subscription to see the next 12 months.</p>
          <button type="button" className="button start" onClick={() => open({ kind: 'pick' })}>Add subscription</button>
        </section>
      ) : (
        <>
          <div className="blocks">
            <div className="block" style={{ background: blockColor(0) }}><h2>Next 12 months</h2><p><strong className="amount">{formatCents(total)}</strong>{formatCents(Math.round(total / 12))} a month on average</p></div>
            <div className="block" style={{ background: blockColor(1) }}><h2>Most expensive month</h2><p><strong className="amount">{formatCents(peak.totalCents)}</strong>{uneven ? formatMonth(peak.month) : 'Every month is the same'}</p></div>
            <div className="block outline"><h2>Monthly budget</h2><Budget /></div>
          </div>
          <section className="card">
            <h2>Month by month</h2>
            <p className="muted">Select a month to see its charges.</p>
            <div className="bars">
              <div className="bars-axis" aria-hidden="true"><span>{whole(top)}</span><span>{whole(top / 2)}</span><span>$0</span></div>
              <div className="bars-plot">
                {budgetCents !== undefined && (
                  <div className="bars-budget" style={{ bottom: `${(budgetCents / top) * 100}%` }}><span>Budget {whole(budgetCents)}</span></div>
                )}
                {months.map((m) => (
                  <button
                    key={m.month}
                    type="button"
                    aria-pressed={m.month === shown.month}
                    aria-label={`${formatMonth(m.month)}: ${formatCents(m.totalCents)}`}
                    title={`${formatMonth(m.month)}: ${formatCents(m.totalCents)}`}
                    onClick={() => setPicked(m.month)}
                  >
                    <span style={{ height: `${(m.totalCents / top) * 100}%` }} />
                  </button>
                ))}
              </div>
              <div className="bars-months" aria-hidden="true">{months.map((m) => <span key={m.month}>{formatShort(m.month).slice(0, 3)}</span>)}</div>
            </div>
          </section>

          <div className="split">
            <section className="card" aria-live="polite">
              <div className="row between gap"><h2>{formatMonth(shown.month)}</h2><strong>{formatCents(shown.totalCents)}</strong></div>
              {shown.charges.length ? (
                <ul className="rows">
                  {shown.charges.map((c) => (
                    <li key={`${c.id}-${c.date}`}>
                      <Link to={`/subscriptions/${c.id}`} className="charge-row">
                        <ServiceTile name={c.name} />
                        <span className="grow"><strong>{c.name}</strong><br /><span className="muted">{formatDate(c.date)}{c.paid ? ' · charged' : ''}</span></span>
                        <span>{formatCents(c.amountCents)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p>No charges this month.</p>}
            </section>
            <div className="side">
              {categories.length > 0 && (
                <section className="card">
                  <h2>By category</h2>
                  <p className="muted">Average per month</p>
                  <ul className="categories">
                    {categories.map((c) => (
                      <li key={c.category}>
                        <Link to={`/?category=${encodeURIComponent(c.category)}`}>
                          <span className="row between gap"><span>{c.category}</span><strong>{formatCents(c.cents)}</strong></span>
                          <span className="track"><span style={{ width: `${(c.cents / categories[0].cents) * 100}%` }} /></span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
          <p className="muted">Assumes current prices and that free trials turn into paid plans.</p>
        </>
      )}
    </>
  );
}
