import { describe, expect, it } from 'vitest';
import { fromJson, toCsv, toJson } from './backup';
import { createSampleData } from './fixtures';
import { fromDraft, validateDraft } from './subscriptions';
import type { Draft } from './types';

const today = '2026-12-30';
const draft: Draft = { name: 'Gym', price: '30', cycle: 'monthly', category: 'Other', nextRenewal: today, reminderDays: 3, notes: '', account: ' someone@example.com ', trial: false };

describe('account address', () => {
  it('is trimmed, optional and can be cleared', () => {
    expect(validateDraft(draft, [], today)).toEqual({});
    expect(fromDraft(draft, 'a').account).toBe('someone@example.com');
    expect('account' in fromDraft({ ...draft, account: ' ' }, 'a', fromDraft(draft, 'a'))).toBe(false);
  });
  it('rejects a half-typed address', () => expect(validateDraft({ ...draft, account: 'someone' }, [], today).account).toBeTruthy());
  it('survives a backup, and a bad value does not cost the plan', () => {
    const [plan] = createSampleData(today);
    const full = { ...plan, account: 'someone@example.com', card: '0042' };
    expect(fromJson(toJson([full]))).toEqual([full]);
    expect(fromJson(JSON.stringify([{ ...plan, account: 5 }]))).toEqual([plan]);
    expect(toCsv([full])).toContain('active,0042,someone@example.com,https://www.netflix.com/account,');
  });
});
