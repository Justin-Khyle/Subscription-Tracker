import { describe, expect, it } from 'vitest';
import { arrange } from './arrange';
import { createSampleData } from './fixtures';
import { NO_RENEWAL } from './subscriptions';

const [netflix, icloud, notion, spotify] = createSampleData('2026-12-30');
const list = [
  { ...netflix, account: 'Me@example.com', card: '1111' },
  { ...icloud, account: 'me@example.com' },
  { ...notion, cycle: 'yearly' as const, card: '2222' },
  { ...spotify, name: 'ToonBee', cycle: 'lifetime' as const, nextRenewal: NO_RENEWAL, priceCents: 99900 },
  { ...spotify, status: 'paused' as const },
];
const show = (by: Parameters<typeof arrange>[1]['by'], query = '', category = '') =>
  arrange(list, { by, query, category }).map((g) => `${g.title}: ${g.plans.map((s) => s.name).join(', ')}`);

describe('home list', () => {
  it('puts upcoming plans first, then lifetime, then stopped', () =>
    expect(show('renewal')).toEqual([': Netflix, iCloud+, Notion', 'Lifetime: ToonBee', 'Paused and cancelled: Spotify']));
  it('compares prices over a year', () => expect(show('price')[0]).toBe(': Netflix, iCloud+, Notion'));
  it('groups one account whatever its capitals, with the rest last', () =>
    expect(show('account')).toEqual(['Me@example.com: Netflix, iCloud+', 'No Gmail added: Notion, Spotify, ToonBee']));
  it('groups by card', () => expect(show('card').map((g) => g.split(':')[0])).toEqual(['Card ending in 1111', 'Card ending in 2222', 'No card added']));
  it('finds by name, account or card', () => {
    expect(show('renewal', 'ME@')).toEqual([': Netflix, iCloud+']);
    expect(show('renewal', '2222')).toEqual([': Notion']);
    expect(show('renewal', 'nothing')).toEqual([]);
    expect(show('renewal', '', 'Music')).toEqual([]);
  });
});
