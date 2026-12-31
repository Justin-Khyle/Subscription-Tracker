import { describe, expect, it } from 'vitest';
import { fromJson, toCsv, toJson } from './backup';
import { createSampleData } from './fixtures';
import { fromDraft, lastFour, validateDraft } from './subscriptions';
import type { Draft } from './types';

const today = '2026-12-30';
const draft: Draft = { name: 'Gym', price: '30', cycle: 'monthly', category: 'Other', nextRenewal: today, reminderDays: 3, notes: '', card: '0042', trial: false };

describe('card digits', () => {
  it('keeps leading zeros and is optional', () => {
    expect(fromDraft(draft, 'a').card).toBe('0042');
    expect('card' in fromDraft({ ...draft, card: '' }, 'a', fromDraft(draft, 'a'))).toBe(false);
    expect(validateDraft({ ...draft, card: '' }, [], today)).toEqual({});
  });
  it('rejects a partial number', () => expect(validateDraft({ ...draft, card: '12' }, [], today).card).toBeTruthy());
  it('never keeps a whole card number', () => {
    expect(lastFour('4242 4242 4242 1234')).toBe('1234');
    expect(lastFour('12345')).toBe('1234');
  });
  it('survives a backup, and drops anything but 4 digits', () => {
    const plan = { ...createSampleData(today)[0], card: '0042' };
    expect(fromJson(toJson([plan]))).toEqual([plan]);
    const { card: _, ...bare } = plan;
    expect(fromJson(toJson([{ ...plan, card: '4242424242421234' }]))).toEqual([bare]);
    expect(toCsv([plan])).toContain('active,0042,');
  });
});
