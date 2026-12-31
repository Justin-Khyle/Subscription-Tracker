import { describe, expect, it } from 'vitest';
import { createSampleData } from './fixtures';
import { axisTop, byCategory, forecast } from './forecast';
import type { Subscription } from './types';

const TODAY = '2026-11-15';
const plan = (changes: Partial<Subscription> = {}): Subscription => ({ ...createSampleData(TODAY)[0], history: [], priceCents: 1000, nextRenewal: '2026-11-20', billingDay: 20, ...changes });
const sums = (s: Subscription, n = 4) => forecast([s], TODAY, n).map((m) => m.totalCents);

describe('forecast', () => {
  it('starts with this month and counts charges already made in it', () => {
    const months = forecast([plan({ nextRenewal: '2026-12-02', billingDay: 2, history: [{ date: '2026-10-02', amountCents: 900 }, { date: '2026-11-02', amountCents: 900 }] })], TODAY, 2);
    expect(months.map((m) => [m.month, m.totalCents])).toEqual([['2026-11-01', 900], ['2026-12-01', 1000]]);
    expect(months[0].charges[0].paid).toBe(true);
  });
  it('puts each cycle in the months it really charges', () => {
    expect(sums(plan({ cycle: 'quarterly' }))).toEqual([1000, 0, 0, 1000]);
    expect(sums(plan({ cycle: 'yearly' }), 13)).toEqual([1000, ...Array(11).fill(0), 1000]);
    expect(sums(plan({ cycle: 'weekly' }), 2)).toEqual([2000, 4000]);
  });
  it('counts trials but not stopped plans', () => {
    expect(sums(plan({ status: 'trial' }), 1)).toEqual([1000]);
    expect(sums(plan({ status: 'paused' }), 1)).toEqual([0]);
    expect(sums(plan({ status: 'cancelled' }), 1)).toEqual([0]);
  });
});

it('groups active plans by category, largest first', () => {
  expect(byCategory([plan({ category: 'A' }), plan({ category: 'B', priceCents: 3000 }), plan({ category: 'A' }), plan({ category: 'C', status: 'paused' })]))
    .toEqual([{ category: 'B', cents: 3000, count: 1 }, { category: 'A', cents: 2000, count: 2 }]);
});

it('rounds the axis up to a clean number', () => expect([0, 6799, 10000, 11000].map(axisTop)).toEqual([1000, 8000, 10000, 20000]));
