// Every change to the user's data is one of these actions, so state changes are
// easy to follow and every screen stays in step.
import { rollForward } from './subscriptions';
import type { CalendarLink, Status, Subscription } from './types';

export type Action =
  | { type: 'add'; subscription: Subscription }
  | { type: 'update'; subscription: Subscription }
  | { type: 'setStatus'; id: string; status: Status; today: string }
  | { type: 'patch'; id: string; changes: Partial<Pick<Subscription, 'reminderOn' | 'reminderDays' | 'notes'>> }
  | { type: 'remove'; id: string }
  | { type: 'link'; id: string; calendar: CalendarLink | undefined }
  | { type: 'import'; list: Subscription[] };

export function reducer(list: Subscription[], action: Action): Subscription[] {
  const change = (id: string, fn: (s: Subscription) => Subscription) => list.map((s) => (s.id === id ? fn(s) : s));
  switch (action.type) {
    case 'add':
      // Append only: adding must never hide or remove what is already tracked.
      return [...list, action.subscription];
    case 'update':
      return change(action.subscription.id, () => action.subscription);
    case 'setStatus':
      // Move a stale date forward under the OLD status first, so resuming a paused
      // plan never invents charges for the time it was paused.
      return change(action.id, (s) => {
        const current = rollForward(s, action.today);
        const { trialEnds, ...rest } = current;
        const stopping = action.status === 'paused' || action.status === 'cancelled';
        if (stopping) return { ...current, status: action.status, ...(current.status === 'trial' && { trialEnds: current.nextRenewal }) };
        // Undoing a stopped trial returns to the trial while it still has time left.
        if (current.status !== 'trial' && trialEnds && trialEnds >= action.today) return { ...rest, status: 'trial', nextRenewal: trialEnds };
        return { ...rest, status: action.status };
      });
    case 'patch':
      return change(action.id, (s) => ({ ...s, ...action.changes }));
    case 'remove':
      return list.filter((s) => s.id !== action.id);
    case 'link':
      return change(action.id, ({ calendar: _, ...s }) => (action.calendar ? { ...s, calendar: action.calendar } : s));
    case 'import': {
      // Restoring merges: matching plans are overwritten, everything else stays. A backup's
      // calendar links are ignored because those events may no longer exist.
      const incoming = new Map(action.list.map(({ calendar: _, ...s }) => [s.id, s as Subscription]));
      const merged = list.map((s) => {
        const next = incoming.get(s.id);
        incoming.delete(s.id);
        return next ? { ...next, ...(s.calendar && { calendar: s.calendar }) } : s;
      });
      return [...merged, ...incoming.values()];
    }
  }
}
