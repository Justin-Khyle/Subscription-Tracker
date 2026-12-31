import { ArrowUpRight, ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ReminderOptions } from '../components/SubscriptionForm';
import { blockColor, ServiceTile, STATUS_LABEL, Toggle } from '../components/ui';
import { accountLink, serviceFor, siteName } from '../domain/catalog';
import { formatDate, formatShort, monthName, relativeDays } from '../domain/dates';
import { formatCents } from '../domain/money';
import { CYCLES, hasUpcomingDate, isLifetime, monthlyCents, priceStory } from '../domain/subscriptions';
import { needsSignIn } from '../state/platform';
import { useStore } from '../state/store';

const Fact = ({ label, children }: { label: string; children: ReactNode }) => <div className="fact"><dt>{label}</dt><dd>{children}</dd></div>;

export function Detail() {
  const { id } = useParams();
  const { list, today, dispatch, open, notify, calendarOn } = useStore();
  const navigate = useNavigate();
  const { key } = useLocation();
  const s = list.find((item) => item.id === id);

  if (!s) {
    return (
      <section className="empty">
        <h1>Subscription not found</h1>
        <Link to="/" className="button">Show all subscriptions</Link>
      </section>
    );
  }

  const service = serviceFor(s.name);
  const site = accountLink(s);
  const live = hasUpcomingDate(s);
  const lifetime = isLifetime(s);
  const story = priceStory(s);
  const { per } = CYCLES[s.cycle];
  const edit = () => open({ kind: 'form', editId: s.id });
  const add = (what: string) => <button type="button" className="link" onClick={edit}>{what}</button>;

  return (
    <div className="narrow">
      {/* History "back" preserves the search; a direct visit falls back to the list. */}
      <button type="button" className="back" onClick={() => (key !== 'default' ? navigate(-1) : navigate('/'))}>
        <ChevronLeft size={18} aria-hidden="true" /> Back
      </button>
      <header className="page-header">
        <div className="row gap"><ServiceTile name={s.name} large /><h1>{s.name}</h1></div>
        <button type="button" className="button secondary" onClick={edit}>Edit</button>
      </header>

      <div className="blocks pair">
        <div className="block" style={{ background: blockColor(0) }}>
          <h2>{lifetime ? 'Lifetime' : 'Price'}</h2>
          <p><strong className="amount">{s.priceCents ? formatCents(s.priceCents) : 'Free'}</strong>{lifetime ? (s.priceCents ? 'Paid once' : 'Nothing to pay') : `per ${per}${s.cycle === 'monthly' ? '' : `, ${formatCents(monthlyCents(s))} a month on average`}`}</p>
        </div>
        <div className="block" style={{ background: blockColor(1) }}>
          <h2>{s.status === 'trial' ? 'Trial ends' : 'Renews'}</h2>
          <p><strong className="amount">{live ? formatShort(s.nextRenewal) : lifetime ? 'Never' : STATUS_LABEL[s.status]}</strong>{live ? `${s.nextRenewal.slice(0, 4)}, ${relativeDays(today, s.nextRenewal).toLowerCase()}` : lifetime ? 'No reminders needed' : 'Not counted in your spending'}</p>
        </div>
      </div>

      <div className="account">
        {site ? (
          <>
            <a className="button" target="_blank" rel="noreferrer" href={site}>Go to my account <ArrowUpRight size={18} aria-hidden="true" /></a>
            <p className="muted">Opens {siteName(site)}.{s.account && ` Sign in with ${s.account}.`} <button type="button" className="link" onClick={edit}>Change link</button></p>
          </>
        ) : (
          <>
            <button type="button" className="button secondary" onClick={edit}>Add account link</button>
            <p className="muted">Save the page where you sign in to {s.name}, and it will open from here.</p>
          </>
        )}
      </div>

      <dl>
        {live && (
          <Fact label="Reminder">
            <div className="row gap">
              <Toggle checked={s.reminderOn} label="Renewal reminder" onChange={(on) => { if (dispatch({ type: 'patch', id: s.id, changes: { reminderOn: on } })) notify(on ? 'Reminder turned on.' : 'Reminder turned off. Your subscription stays active.'); }} />
              {s.reminderOn && (
                <select aria-label="Remind me" value={s.reminderDays} onChange={(e) => { if (dispatch({ type: 'patch', id: s.id, changes: { reminderDays: Number(e.target.value) } })) notify('Reminder timing saved.'); }}>
                  <ReminderOptions />
                </select>
              )}
            </div>
            <span className="muted">{!s.reminderOn ? 'Off' : needsSignIn ? 'Sent by email in the morning' : calendarOn ? 'Sent through your Google Calendar' : <>Shown only in this app. <Link to="/preferences" className="inline-link">Get them on your phone</Link></>}</span>
          </Fact>
        )}
        <Fact label="Gmail">{s.account ?? add('Add Gmail')}</Fact>
        <Fact label="Card">{s.card ? `Ending in ${s.card}` : add('Add card')}</Fact>
        <Fact label="Category">{s.category}</Fact>
        <Fact label="Notes">
          {s.notes}
          <button type="button" className="link" onClick={() => open({ kind: 'notes', id: s.id })}>{s.notes ? 'Edit notes' : 'Add notes'}</button>
        </Fact>
      </dl>

      {s.history.length > 0 && (
        <details>
          <summary>Past charges ({s.history.length})</summary>
          {story && <p>The price {story.diffCents > 0 ? 'went up' : 'dropped'} by {formatCents(Math.abs(story.diffCents))} in {monthName(story.date)}.</p>}
          <ul>{s.history.map((c) => <li key={c.date} className="row between"><span>{formatDate(c.date)}</span><span>{formatCents(c.amountCents)}</span></li>).reverse()}</ul>
        </details>
      )}

      {!lifetime && (
        <section className="group">
          <h2>Want to cancel?</h2>
          <p>{service?.cancelSteps ?? `Sign in to ${s.name}, open your account or billing settings, and look for the cancel option.`} This tracker does not stop the billing itself.</p>
          <a className="button secondary start" target="_blank" rel="noreferrer" href={service?.guideUrl ?? `https://www.google.com/search?q=${encodeURIComponent(`how to cancel ${s.name} subscription`)}`}>
            {service?.guideUrl ? 'Open official guide' : 'Search for cancel steps'} <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </section>
      )}

      <div className="quiet-actions">
        {live && <button type="button" className="link" onClick={() => open({ kind: 'confirm', id: s.id, to: 'paused' })}>Pause tracking</button>}
        {live && <button type="button" className="link" onClick={() => open({ kind: 'confirm', id: s.id, to: 'cancelled' })}>Mark as cancelled</button>}
        {!live && !lifetime && <button type="button" className="link" onClick={() => { if (dispatch({ type: 'setStatus', id: s.id, status: 'active', today })) notify(`Tracking restored for ${s.name}. Your totals are updated.`); }}>{s.status === 'paused' ? 'Resume tracking' : 'Undo cancellation'}</button>}
        <button type="button" className="link danger" onClick={() => open({ kind: 'confirm', id: s.id, to: 'deleted' })}>Delete</button>
      </div>
    </div>
  );
}
