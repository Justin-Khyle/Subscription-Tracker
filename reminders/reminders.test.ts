// Runs Code.gs with stand-ins for Google's services.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { rollForward } from '../src/domain/subscriptions';
import type { Subscription } from '../src/domain/types';

const plan = (changes: Partial<Subscription>): Subscription => ({
  id: 'a', name: 'Netflix', category: 'Entertainment', priceCents: 1799, cycle: 'monthly', nextRenewal: '2027-01-04', billingDay: 4,
  status: 'active', reminderOn: true, reminderDays: 3, notes: '', history: [], ...changes,
});
const wrap = (v: unknown) =>
  typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { arrayValue: {} };

function load(plans: Subscription[], start: string) {
  const mail: { to: string; subject: string; body: string; htmlBody: string }[] = [];
  const props = new Map<string, string>();
  const triggers: { fn: string }[] = [];
  const requests: { url: string; headers: Record<string, string> }[] = [];
  const world = { today: start, code: 200, mailFails: false };
  const builder = (fn: string) => { const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, create: () => triggers.push({ fn }) }; return b; };
  const context: Record<string, any> = {
    Session: { getScriptTimeZone: () => 'America/Los_Angeles', getEffectiveUser: () => ({ getEmail: () => 'me@example.com' }) },
    Utilities: { formatDate: (d: Date, _zone: string, pattern: string) => (pattern === 'yyyy-MM-dd' ? world.today : d.toISOString().slice(0, 10)) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v) }) },
    ScriptApp: {
      getOAuthToken: () => 'token', newTrigger: builder,
      getProjectTriggers: () => triggers.map((t) => ({ t, getHandlerFunction: () => t.fn })),
      deleteTrigger: (x: { t: { fn: string } }) => triggers.splice(triggers.indexOf(x.t), 1),
    },
    MailApp: { sendEmail: (m: (typeof mail)[number]) => { if (world.mailFails) throw new Error('mail'); mail.push(m); } },
    // One plan per page, so paging is exercised too.
    UrlFetchApp: { fetch: (url: string, options: { headers: Record<string, string> }) => {
      requests.push({ url, headers: options.headers });
      const at = Number(/pageToken=(\d+)/.exec(url)?.[1] ?? 0);
      const documents = plans[at] && [{ fields: Object.fromEntries(Object.entries(plans[at]).map(([k, v]) => [k, wrap(v)])) }];
      const body = { ...(documents && { documents }), ...(at + 1 < plans.length && { nextPageToken: String(at + 1) }) };
      return { getResponseCode: () => world.code, getContentText: () => JSON.stringify(body) };
    } },
  };
  runInNewContext(readFileSync(new URL('./Code.gs', import.meta.url), 'utf8'), context);
  return { mail, triggers, requests, world, run: () => context.sendReminders(), setup: () => context.setup(), roll: context.rollForward };
}

describe('email reminders', () => {
  it('sends once per renewal, on the chosen day, and again next cycle', () => {
    const t = load([plan({})], '2026-12-31');
    t.run();
    expect(t.mail).toHaveLength(0);
    for (const day of ['2027-01-01', '2027-01-02', '2027-01-04', '2027-01-05']) { t.world.today = day; t.run(); }
    expect(t.mail.map((m) => m.subject)).toEqual(['Netflix renews in 3 days']);
    expect(t.mail[0].body).toContain('$17.99 every month');
    t.world.today = '2027-02-01';
    t.run();
    expect(t.mail).toHaveLength(2);
  });

  it('catches up after a missed morning or a failed email', () => {
    const t = load([plan({})], '2027-01-01');
    t.world.mailFails = true;
    expect(() => t.run()).toThrow();
    t.world.mailFails = false;
    t.world.today = '2027-01-03';
    t.run();
    expect(t.mail[0].subject).toBe('Netflix renews tomorrow');
  });

  it('leaves out paused, cancelled and switched-off plans, and words trials differently', () => {
    const t = load([plan({ id: '1', status: 'paused' }), plan({ id: '2', status: 'cancelled' }), plan({ id: '3', reminderOn: false }), plan({ id: '4', name: 'A <b> trial', status: 'trial' })], '2027-01-03');
    t.run();
    expect(t.mail).toHaveLength(1);
    expect(t.mail[0].subject).toBe('A <b> trial free trial ends tomorrow');
    expect(t.mail[0].htmlBody).not.toContain('A <b> trial');
  });

  it('puts several renewals in one email', () => {
    const t = load([plan({ id: '1' }), plan({ id: '2', name: 'Hulu', nextRenewal: '2027-01-03' })], '2027-01-02');
    t.run();
    expect(t.mail).toHaveLength(1);
    expect(t.mail[0].body.indexOf('Hulu')).toBeLessThan(t.mail[0].body.indexOf('Netflix'));
  });

  it('setup sends a test and never leaves two daily checks', () => {
    const t = load([plan({})], '2026-12-31');
    t.setup();
    t.setup();
    expect(t.triggers).toEqual([{ fn: 'sendReminders' }]);
    expect(t.mail[0].body).toContain('Netflix');
    expect(t.requests[0].headers['X-Goog-User-Project']).toBeTruthy();
  });

  it('stops loudly when the list cannot be read', () => {
    const t = load([plan({})], '2027-01-02');
    t.world.code = 403;
    expect(() => t.run()).toThrow(/403/);
  });

  it('works out dates exactly as the website does', () => {
    const { roll } = load([], '2027-01-01');
    for (const cycle of ['weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'] as const)
      for (const day of ['28', '29', '30', '31'])
        for (const today of ['2027-02-28', '2027-03-01', '2028-02-29', '2028-12-31']) {
          const p = plan({ cycle, nextRenewal: `2026-12-${day}`, billingDay: Number(day), status: 'trial' });
          const site = rollForward(p, today);
          expect(roll(p, today)).toMatchObject({ nextRenewal: site.nextRenewal, status: site.status });
        }
  });
});
