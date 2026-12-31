// Rules added when the class project became an app for real use.
import { describe, expect, it } from 'vitest';
import { fromJson, toCsv, toJson } from './backup';
import { eventFor, inSync, linkFor, recurrence } from './calendar';
import { createSampleData } from './fixtures';
import { reducer } from './reducer';
import { dueWithin, fromDraft, monthlyCents, nextDate, rollForward } from './subscriptions';
import type { Subscription } from './types';

const TODAY = '2026-11-03';
const plan = (changes: Partial<Subscription> = {}): Subscription => ({ ...createSampleData(TODAY)[0], ...changes });

describe('billing cycles', () => {
  it('converts every cycle to a monthly cost', () => {
    const cost = (cycle: Subscription['cycle']) => monthlyCents(plan({ priceCents: 1200, cycle }));
    expect([cost('weekly'), cost('monthly'), cost('quarterly'), cost('semiannual'), cost('yearly')]).toEqual([5200, 1200, 400, 200, 100]);
  });
  it('steps each cycle by the right amount', () => {
    const step = (cycle: Subscription['cycle']) => nextDate(plan({ cycle, billingDay: 30 }), '2026-11-30');
    expect([step('weekly'), step('quarterly'), step('semiannual'), step('yearly')]).toEqual(['2026-12-07', '2027-02-28', '2027-05-30', '2027-11-30']);
  });
});

describe('free trials', () => {
  const trial = plan({ status: 'trial', nextRenewal: '2026-11-08', billingDay: 8 });
  it('shows a trial about to charge among upcoming payments', () => expect(dueWithin([trial], TODAY, 7)).toHaveLength(1));
  it('comes back as a trial when a pause is undone in time, and as paid when it is not', () => {
    const paused = reducer([trial], { type: 'setStatus', id: 'netflix', status: 'paused', today: TODAY });
    const back = reducer(paused, { type: 'setStatus', id: 'netflix', status: 'active', today: '2026-11-05' })[0];
    expect([back.status, back.nextRenewal, back.trialEnds]).toEqual(['trial', '2026-11-08', undefined]);
    const late = reducer(paused, { type: 'setStatus', id: 'netflix', status: 'active', today: '2026-11-20' })[0];
    expect([late.status, late.nextRenewal]).toEqual(['active', '2026-12-08']);
  });
});

describe('calendar events', () => {
  it('repeats on the billing day, using the last day of short months', () => {
    expect(recurrence(plan({ billingDay: 4 }))).toBe('RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=4');
    expect(recurrence(plan({ billingDay: 31 }))).toBe('RRULE:FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30,31;BYSETPOS=-1');
    expect(recurrence(plan({ cycle: 'yearly', billingDay: 4 }))).toBe('RRULE:FREQ=MONTHLY;INTERVAL=12;BYMONTHDAY=4');
    expect(recurrence(plan({ cycle: 'weekly' }))).toBe('RRULE:FREQ=WEEKLY');
  });
  it('reminds at 9 AM the chosen number of days before', () => {
    const e = eventFor(plan({ reminderDays: 1 }));
    expect([e.startTime, e.endTime, e.overrideReminders[0].minutes]).toEqual(['2026-11-04T00:00:00', '2026-11-05T00:00:00', 900]);
  });
  it('needs no update when a renewal simply passes, but does when the plan changes', () => {
    const linked = plan();
    linked.calendar = linkFor(linked, 'e1');
    expect(inSync(rollForward(linked, '2027-02-20'), true)).toBe(true);
    expect(inSync({ ...linked, priceCents: 1 }, true)).toBe(false);
    expect(inSync({ ...linked, nextRenewal: '2026-11-09', billingDay: 9 }, true)).toBe(false);
    expect(inSync({ ...linked, status: 'cancelled' }, true)).toBe(false);
    expect(inSync(linked, false)).toBe(false);
  });
  it('keeps the link through an edit', () => {
    const linked = plan({ calendar: { eventId: 'e1', start: '2026-11-04', key: 'k' } });
    const draft = { name: 'Netflix', price: '20', cycle: 'monthly' as const, category: 'Other', nextRenewal: linked.nextRenewal, reminderDays: 3, notes: '', trial: false };
    expect(fromDraft(draft, linked.id, linked).calendar?.eventId).toBe('e1');
  });
});

describe('backups', () => {
  it('round-trips, without calendar links', () => {
    const list = createSampleData(TODAY);
    expect(fromJson(toJson([plan({ calendar: { eventId: 'e', start: TODAY, key: 'k' } }), ...list.slice(1)]))).toEqual(list);
    expect(fromJson('not json')).toBeNull();
  });
  it('merges on restore and keeps plans the backup lacks', () => {
    const next = reducer([plan({ calendar: { eventId: 'e', start: TODAY, key: 'k' } }), plan({ id: 'mine' })], { type: 'import', list: [plan({ priceCents: 5 }), plan({ id: 'new' })] });
    expect(next.map((s) => s.id)).toEqual(['netflix', 'mine', 'new']);
    expect([next[0].priceCents, next[0].calendar?.eventId]).toEqual([5, 'e']);
  });
  it('quotes CSV cells and disarms formulas', () => expect(toCsv([plan({ name: '=1+1', notes: 'a "b", c' })]).split('\n')[1]).toContain("'=1+1,Other,15.49,Monthly,2026-11-04,active,,,,\"a \"\"b\"\", c\""));
});
