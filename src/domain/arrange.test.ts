import { describe, expect, it } from 'vitest';
import { arrange } from './arrange';
import { createSampleData } from './fixtures';
import { NO_RENEWAL } from './subscriptions';

const [netflix, icloud, notion, spotify] = createSampleData('2026-12-30');
const list = [
  { ...netflix, account: 'Me@example.com', card: '1111' }, // Dec 31, 2026
  { ...icloud, account: 'me@example.com' }, // Jan 2, 2027
  { ...notion, cycle: 'yearly' as const, card: '2222', nextRenewal: '2027-05-26' },
  { ...spotify, id: 'toon', name: 'ToonBee', cycle: 'lifetime' as const, nextRenewal: NO_RENEWAL, priceCents: 99900 },
  { ...spotify, status: 'paused' as const },
];
const get = (by: Parameters<typeof arrange>[1]['by'], query = '', category = '') => arrange(list, { by, query, category });
const names = (plans: { name: string }[]) => plans.map((s) => s.name).join(', ');
const columns = (...args: Parameters<typeof get>) => get(...args).columns.map((g) => `${g.title}: ${names(g.plans)}`);

describe('home page', () => {
  it('makes a column for each quarter with a renewal, in order', () => {
    expect(columns('renewal')).toEqual(['Oct to Dec 2026: Netflix', 'Jan to Mar 2027: iCloud+', 'Apr to Jun 2027: Notion']);
    expect(get('renewal').columns.map((g) => g.cents)).toEqual([1549, 299, 1000]);
  });
  it('keeps lifetime and stopped plans apart', () => {
    expect(names(get('renewal').lifetime)).toBe('ToonBee');
    expect(names(get('renewal').stopped)).toBe('Spotify');
  });
  it('compares prices over a year', () => expect(names(get('price').list)).toBe('Netflix, iCloud+, Notion'));
  it('groups one account whatever its capitals, with the rest last', () => {
    expect(columns('account')).toEqual(['Me@example.com: Netflix, iCloud+', 'No Gmail added: Notion, ToonBee']);
    expect(get('account').columns.map((g) => g.cents)).toEqual([(1549 + 299) * 12, 1000]);
  });
  it('groups by card', () => expect(columns('card').map((g) => g.split(':')[0])).toEqual(['Card 1111', 'Card 2222', 'No card added']));
  it('finds by name, account or card', () => {
    expect(columns('category', 'ME@')).toEqual(['Other: Netflix, iCloud+']);
    expect(columns('category', '2222')).toEqual(['Other: Notion']);
    expect(columns('category', 'nothing')).toEqual([]);
    expect(columns('category', '', 'Music')).toEqual([]);
  });
});
