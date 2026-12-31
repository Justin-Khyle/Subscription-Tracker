import { describe, expect, it } from 'vitest';
import { fromJson, toCsv, toJson } from './backup';
import { createSampleData } from './fixtures';
import { forecast } from './forecast';
import { dueWithin, fromDraft, NO_RENEWAL, renewalsInMonth, rollForward, totals, validateDraft } from './subscriptions';
import type { Draft } from './types';

const today = '2026-12-30';
const draft: Draft = { name: 'ToonBee.AI', price: '194', cycle: 'lifetime', category: 'Creative', nextRenewal: '', reminderDays: 3, notes: '', trial: false };
const plan = fromDraft(draft, 'toonbee');

describe('lifetime plans', () => {
  it('need no date and may be free', () => {
    expect(validateDraft(draft, [], today)).toEqual({});
    expect(validateDraft({ ...draft, price: '0' }, [], today)).toEqual({});
    expect(validateDraft({ ...draft, price: '0', cycle: 'monthly', nextRenewal: today }, [], today).price).toBeTruthy();
    expect(plan).toMatchObject({ priceCents: 19400, status: 'active', reminderOn: false, nextRenewal: NO_RENEWAL });
  });
  it('never count toward spending, renew or fall due', () => {
    const list = createSampleData(today);
    expect(totals([...list, plan])).toEqual(totals(list));
    expect(forecast([...list, plan], today)).toEqual(forecast(list, today));
    expect(dueWithin([plan], today, 7)).toEqual([]);
    expect(renewalsInMonth([plan], '2026-12-01').size).toBe(0);
    expect(rollForward({ ...plan, nextRenewal: '2020-01-01' }, today).history).toEqual([]);
  });
  it('survive a backup and leave the spreadsheet date empty', () => {
    expect(fromJson(toJson([plan]))).toEqual([plan]);
    expect(toCsv([plan])).toContain('194.00,Lifetime,,active');
  });
  it('can switch to and from a recurring plan', () => {
    const monthly: Draft = { ...draft, cycle: 'monthly', nextRenewal: '2027-01-15' };
    const back = fromDraft(monthly, plan.id, plan);
    expect(back).toMatchObject({ reminderOn: true, billingDay: 15, nextRenewal: '2027-01-15' });
    expect(fromDraft({ ...draft, trial: true }, plan.id, { ...back, status: 'paused', trialEnds: '2027-01-15' })).toEqual({ ...plan });
  });
});
