// Test data only: the eight plans from the class prototype. The app never loads this.
import { addDays, addMonths, dayOfMonth } from './dates';
import type { Subscription } from './types';

const PLANS: [string, string, number, number][] = [
  ['netflix', 'Netflix', 1549, 1], ['icloud', 'iCloud+', 299, 3], ['notion', 'Notion', 1000, 5], ['spotify', 'Spotify', 1099, 6],
  ['adobe', 'Adobe Photography', 999, 12], ['youtube', 'YouTube Premium', 1399, 16], ['figma', 'Figma', 1500, 19], ['google', 'Google One', 199, 22],
];

export const createSampleData = (today: string): Subscription[] =>
  PLANS.map(([id, name, priceCents, renewsIn]) => {
    const nextRenewal = addDays(today, renewsIn);
    return {
      id, name, category: 'Other', priceCents, cycle: 'monthly', nextRenewal, billingDay: dayOfMonth(nextRenewal), status: 'active',
      reminderOn: true, reminderDays: 3, notes: '',
      history: [4, 3, 2, 1].map((n) => ({ date: addMonths(nextRenewal, -n), amountCents: id === 'netflix' && n > 2 ? 1499 : priceCents })),
    };
  });
