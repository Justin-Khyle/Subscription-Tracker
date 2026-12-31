import { accountLink } from './catalog';
import { restore } from './saved';
import { CYCLES, hasUpcomingDate } from './subscriptions';
import type { Subscription } from './types';

export const toJson = (list: Subscription[]) =>
  JSON.stringify({ app: 'subscription-tracker', version: 1, subscriptions: list.map(({ calendar: _, ...s }) => s) }, null, 2);

/** Reads a backup file, or a list copied out of the class project's browser storage. */
export function fromJson(text: string): Subscription[] | null {
  try {
    const value = JSON.parse(text);
    // Ids become storage paths, so keep only ones the store accepts.
    return restore(Array.isArray(value) ? value : value?.subscriptions)?.filter((s) => /^[\w-]{1,100}$/.test(s.id)) ?? null;
  } catch {
    return null;
  }
}

const cell = (value: string | number) => {
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const text = String(value).replace(/^[=+\-@]/, "'$&");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

export const toCsv = (list: Subscription[]) =>
  [
    ['Name', 'Category', 'Price (USD)', 'Billing cycle', 'Next renewal', 'Status', 'Card', 'Gmail', 'Account link', 'Notes'],
    ...list.map((s) => [s.name, s.category, (s.priceCents / 100).toFixed(2), CYCLES[s.cycle].label, hasUpcomingDate(s) ? s.nextRenewal : '', s.status, s.card ?? '', s.account ?? '', accountLink(s) ?? '', s.notes]),
  ].map((row) => row.map(cell).join(',')).join('\n');
