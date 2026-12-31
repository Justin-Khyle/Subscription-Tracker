// One form for adding (blank or pre-filled) and editing.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { accountLink, CATEGORIES, SERVICES, siteName } from '../domain/catalog';
import { formatCents, parsePrice } from '../domain/money';
import { CYCLES, fromDraft, isLifetime, lastFour, monthlyCents, latestRenewal, validateDraft } from '../domain/subscriptions';
import type { Cycle, Draft, DraftErrors, Subscription } from '../domain/types';
import { open as openState, resumed, takeDraft } from '../state/draft';
import { useStore } from '../state/store';
import { Modal } from './ui';

function initialDraft(existing?: Subscription, serviceId?: string, name = ''): Draft {
  if (existing) {
    return {
      name: existing.name, price: (existing.priceCents / 100).toFixed(2), cycle: existing.cycle, category: existing.category,
      nextRenewal: isLifetime(existing) ? '' : existing.nextRenewal, reminderDays: existing.reminderDays, notes: existing.notes, card: existing.card ?? '', account: existing.account ?? '', site: existing.site ?? '', trial: existing.status === 'trial',
    };
  }
  const service = SERVICES.find((s) => s.id === serviceId);
  return {
    name: service?.name ?? name, price: '', cycle: 'monthly',
    category: service?.category ?? '', nextRenewal: '', reminderDays: 3, notes: '', card: '', account: '', site: '', trial: false,
  };
}

export function SubscriptionForm({ serviceId, name, editId }: { serviceId?: string; name?: string; editId?: string }) {
  const { list, today, dispatch, open, notify } = useStore();
  const navigate = useNavigate();
  const existing = list.find((s) => s.id === editId);
  const [draft, setDraft] = useState(() => resumed.draft ?? initialDraft(existing, serviceId, name));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { takeDraft(); }, []);
  useEffect(() => { openState.draft = draft; }, [draft]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    // After a failed save, re-check while typing so errors clear as they are fixed.
    if (tried) setErrors(validateDraft(next, list, today, editId));
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const found = validateDraft(draft, list, today, editId);
    setErrors(found);
    setTried(true);
    const first = Object.keys(found)[0];
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const saved = fromDraft(draft, editId ?? crypto.randomUUID(), existing);
    if (!dispatch({ type: existing ? 'update' : 'add', subscription: saved })) return;
    open(null);
    if (existing) {
      notify(isLifetime(saved) ? `Changes saved. ${saved.name} is tracked as lifetime.` : `Changes saved. ${saved.name} is ${formatCents(saved.priceCents)} every ${CYCLES[saved.cycle].per}.`);
    } else {
      notify(`${saved.name} added. Your reminders and totals are updated.`);
      navigate('/');
    }
  };

  const field = (key: keyof Draft, label: string, control: (props: { name: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode) => (
    <label className="field">
      <span>{label}</span>
      {control({ name: key, 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `${key}-error` : undefined })}
      {errors[key] && <span className="error" id={`${key}-error`}>{errors[key]}</span>}
    </label>
  );

  const accounts = [...new Set(list.flatMap((s) => s.account ?? []))].sort();
  const known = accountLink({ name: draft.name });
  const cents = parsePrice(draft.price);
  const lifetime = isLifetime(draft);

  return (
    <Modal title={existing ? `Edit ${existing.name}` : 'Add subscription'} onClose={() => open(null)}>
      <p>{existing ? 'Changes apply from the next renewal.' : 'Your statement or the service’s billing page shows the price and next date.'}</p>
      <form ref={form} onSubmit={save} noValidate>
        {field('name', 'Subscription name', (p) => <input {...p} value={draft.name} maxLength={40} onChange={(e) => set('name', e.target.value)} placeholder="Such as Netflix" />)}
        <div className="columns">
          {field('price', lifetime ? 'Price paid once (USD)' : 'Price (USD)', (p) => <input {...p} inputMode="decimal" value={draft.price} onChange={(e) => set('price', e.target.value)} placeholder="Enter price" />)}
          {field('cycle', 'Billing cycle', (p) => (
            <select {...p} value={draft.cycle} onChange={(e) => set('cycle', e.target.value as Draft['cycle'])}>
              {(Object.keys(CYCLES) as Cycle[]).map((c) => <option key={c} value={c}>{CYCLES[c].label}</option>)}
            </select>
          ))}
          {field('category', 'Category', (p) => (
            <select {...p} value={draft.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          ))}
          {!lifetime && field('nextRenewal', 'Next renewal', (p) => <input {...p} type="date" min={today} max={latestRenewal(today)} value={draft.nextRenewal} onChange={(e) => set('nextRenewal', e.target.value)} />)}
        </div>
        {lifetime && <p className="muted">Lifetime plans stay in your list. They never renew, send reminders or count toward your spending.</p>}
        {!lifetime && draft.cycle !== 'monthly' && cents !== null && <p className="muted">{formatCents(cents)} every {CYCLES[draft.cycle].per} · {formatCents(monthlyCents({ priceCents: cents, cycle: draft.cycle }))} monthly equivalent</p>}
        {!lifetime && field('reminderDays', 'Remind me', (p) => (
          <select {...p} value={draft.reminderDays} onChange={(e) => set('reminderDays', Number(e.target.value))}>
            <ReminderOptions />
          </select>
        ))}
        {/* A stopped plan cannot become a trial, so the box is only offered when it would do something. */}
        {!lifetime && existing?.status !== 'paused' && existing?.status !== 'cancelled' && (
          <label className="check">
            <input type="checkbox" checked={draft.trial} onChange={(e) => set('trial', e.target.checked)} />
            Free trial (the date above is when billing starts)
          </label>
        )}
        {field('account', 'Gmail used (optional)', (p) => <input {...p} type="email" autoComplete="off" list="accounts" maxLength={100} value={draft.account ?? ''} onChange={(e) => set('account', e.target.value)} placeholder="name@gmail.com" />)}
        <datalist id="accounts">{accounts.map((a) => <option key={a} value={a} />)}</datalist>
        {field('site', 'Account link (optional)', (p) => <input {...p} type="url" autoComplete="off" maxLength={300} value={draft.site ?? ''} onChange={(e) => set('site', e.target.value)} placeholder={known ? `Leave blank to use ${siteName(known)}` : 'Paste the page where you sign in'} />)}
        {field('card', 'Card ending in (optional)', (p) => <input {...p} inputMode="numeric" autoComplete="off" value={draft.card ?? ''} onChange={(e) => set('card', lastFour(e.target.value))} placeholder="Last 4 digits" />)}
        {field('notes', 'Notes (optional)', (p) => <input {...p} value={draft.notes} maxLength={400} onChange={(e) => set('notes', e.target.value)} placeholder="Review this plan before the next renewal." />)}
        {Object.keys(errors).length > 0 && <p className="error" role="alert">Complete the highlighted details to save.</p>}
        <div className="actions">
          <button type="button" className="button secondary" onClick={() => open(null)}>Cancel</button>
          <button type="submit" className="button">{existing ? 'Save changes' : 'Save subscription'}</button>
        </div>
      </form>
    </Modal>
  );
}

export const ReminderOptions = () => (
  <>
    <option value={1}>1 day before</option>
    <option value={3}>3 days before</option>
    <option value={7}>7 days before</option>
  </>
);
