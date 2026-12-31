// One shared store: the list of subscriptions, "today", the open dialog and the
// confirmation banner. Data comes from the backend in platform.ts; each change is shown
// at once and saved one plan at a time.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { inSync } from '../domain/calendar';
import { todayIso } from '../domain/dates';
import { reducer, type Action } from '../domain/reducer';
import { rollForward } from '../domain/subscriptions';
import type { Subscription } from '../domain/types';
import { explain, syncOne } from './calendarSync';
import { open as openState, resumed } from './draft';
import { capability, connect, hosted, type Backend, type Mcp, type Settings } from './platform';

export type Dialog =
  | { kind: 'pick' }
  | { kind: 'form'; serviceId?: string; name?: string; editId?: string }
  | { kind: 'confirm'; id: string; to: 'paused' | 'cancelled' | 'deleted' }
  | { kind: 'calendar' }
  | { kind: 'budget' }
  | { kind: 'notes'; id: string }
  | null;

/** loading: nothing yet. stale: showing this device's older copy. ready: live. failed: no storage. denied: not on the list of people. */
export type Connection = 'loading' | 'stale' | 'ready' | 'failed' | 'denied';

interface Store {
  list: Subscription[];
  today: string;
  connection: Connection;
  /** Returns false, and says why, when the change could not be accepted. */
  dispatch: (action: Action) => boolean;
  dialog: Dialog;
  open: (dialog: Dialog) => void;
  notice: string;
  notify: (message: string) => void;
  budgetCents: number | undefined;
  setBudget: (cents: number | undefined) => Promise<void>;
  calendarOn: boolean;
  setCalendar: (on: boolean) => Promise<void>;
  retryCalendar: () => void;
  calendarBusy: boolean;
  calendarError: string;
}

const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(() => todayIso());
  const [stored, setStored] = useState<Subscription[]>([]);
  // Changes on their way to storage, laid over the stored list. null means "being deleted".
  const [pending, setPending] = useState<ReadonlyMap<string, Subscription | null>>(new Map());
  const [connection, setConnection] = useState<Connection>('loading');
  const [settings, setSettings] = useState<Settings>({ calendar: false });
  const [dialog, setDialog] = useState<Dialog>(() => resumed.dialog ?? null);
  const [notice, notify] = useState('');
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [calendarError, setCalendarError] = useState('');

  const list = useMemo(() => {
    const seen = new Set(stored.map((s) => s.id));
    const added = [...pending].flatMap(([id, s]) => (s && !seen.has(id) ? [s] : []));
    // Passed renewals are worked out on reading and only stored with the next real edit,
    // so simply opening the app on two devices never writes anything.
    return [...stored.flatMap((s) => (pending.has(s.id) ? pending.get(s.id) ?? [] : [s])), ...added].map((s) => rollForward(s, today));
  }, [stored, pending, today]);

  // Async work below needs the newest values, not those from the render that started it.
  const now = useRef({ list, settings, connection, today });
  now.current = { list, settings, connection, today };
  const backend = useRef<Backend | null>(null);

  const open = useCallback((next: Dialog) => {
    openState.dialog = next;
    openState.draft = undefined;
    setDialog(next);
  }, []);

  useEffect(() => {
    let stop = () => {};
    let gone = false;
    const slow = window.setTimeout(() => setConnection((c) => (c === 'loading' ? 'failed' : c)), 15_000);
    const fail = (e?: unknown) => { if (!gone) setConnection((e as { code?: string })?.code === 'permission-denied' ? 'denied' : 'failed'); };
    connect().then((found) => {
      if (gone) return;
      if (!found) return fail();
      backend.current = found;
      stop = found.subscribe((next, confirmed) => {
        setStored(next);
        setConnection((c) => (confirmed || c === 'ready' ? 'ready' : 'stale'));
      }, setSettings, fail);
    }, fail);
    return () => { gone = true; window.clearTimeout(slow); stop(); };
  }, []);

  // A tab can stay open overnight. Look again each minute and whenever it comes back into
  // view, so "In 1 day" and the totals never describe yesterday.
  useEffect(() => {
    const check = () => setToday(todayIso());
    const timer = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  // One save at a time per plan; a newer change to the same plan waits, then replaces it.
  const wanted = useRef(new Map<string, Subscription | null>());
  const saving = useRef(new Set<string>());
  const save = useCallback(async (id: string, value: Subscription | null) => {
    wanted.current.set(id, value);
    setPending(new Map(wanted.current));
    if (saving.current.has(id)) return;
    saving.current.add(id);
    try {
      for (;;) {
        const next = wanted.current.get(id) ?? null;
        try {
          await backend.current!.save(id, next);
        } catch (e) {
          if ((e as { code?: string })?.code !== 'unavailable') throw e;
          await new Promise((r) => setTimeout(r, 800 + Math.random() * 800));
          await backend.current!.save(id, next);
        }
        if ((wanted.current.get(id) ?? null) === next) break;
      }
      // Storage has it; drop the overlay and show the stored copy.
      const final = wanted.current.get(id) ?? null;
      setStored((all) => {
        const at = all.findIndex((s) => s.id === id);
        if (!final) return all.filter((s) => s.id !== id);
        return at < 0 ? [...all, final] : all.map((s) => (s.id === id ? final : s));
      });
    } catch {
      notify('That change could not be saved, so it was undone. Check your connection and try again.');
    } finally {
      wanted.current.delete(id);
      saving.current.delete(id);
      setPending(new Map(wanted.current));
    }
  }, []);

  const apply = useCallback((action: Action) => {
    const before = now.current.list;
    const after = reducer(before, action);
    now.current.list = after;
    const old = new Map(before.map((s) => [s.id, s]));
    const changed: string[] = [];
    for (const s of after) {
      if (old.get(s.id) !== s) { changed.push(s.id); void save(s.id, s); }
      old.delete(s.id);
    }
    for (const id of old.keys()) { changed.push(id); void save(id, null); }
    return { changed, removed: [...old.values()] };
  }, [save]);

  // Calendar work is queued only by changes made on this device, so two open copies of the
  // app never both create the same event.
  const queue = useRef(new Map<string, Subscription | null>());
  const running = useRef(false);
  const runCalendar = useCallback(async () => {
    if (running.current || !queue.current.size) return;
    running.current = true;
    setCalendarBusy(true);
    setCalendarError('');
    try {
      const mcp = await capability<Mcp>('mcp');
      if (!mcp) throw { code: 'server_not_connected' };
      while (queue.current.size) {
        const [id, removed] = queue.current.entries().next().value!;
        const s = removed ?? now.current.list.find((item) => item.id === id);
        if (s) await syncOne(mcp, s, !removed && now.current.settings.calendar, (calendar) => { if (!removed) apply({ type: 'link', id, calendar }); });
        // Leave it queued if it changed again while the calendar was answering.
        const latest = now.current.list.find((item) => item.id === id);
        if (queue.current.get(id) === removed && (removed || !latest || inSync(latest, now.current.settings.calendar))) queue.current.delete(id);
      }
    } catch (e) {
      setCalendarError(explain(e));
    } finally {
      running.current = false;
      setCalendarBusy(false);
    }
  }, [apply]);

  const dispatch = useCallback((action: Action) => {
    if (now.current.connection !== 'ready') {
      notify('Still connecting to your saved data. Try again in a moment.');
      return false;
    }
    const { changed, removed } = apply(action);
    for (const s of removed) if (s.calendar) queue.current.set(s.id, s);
    for (const id of changed) {
      const s = now.current.list.find((item) => item.id === id);
      if (s && !inSync(s, now.current.settings.calendar)) queue.current.set(id, null);
    }
    void runCalendar();
    return true;
  }, [apply, runCalendar]);

  const queueAll = useCallback(() => {
    for (const s of now.current.list) if (!inSync(s, now.current.settings.calendar)) queue.current.set(s.id, null);
    void runCalendar();
  }, [runCalendar]);

  const updateSettings = useCallback(async (changes: Partial<Settings>) => {
    if (now.current.connection !== 'ready' || !backend.current) {
      notify('Still connecting to your saved data. Try again in a moment.');
      return false;
    }
    // Round-tripping drops undefined, which is how a budget is removed.
    const next: Settings = JSON.parse(JSON.stringify({ ...now.current.settings, ...changes }));
    try {
      await backend.current.saveSettings(next);
    } catch {
      notify('That setting could not be saved. Check your connection and try again.');
      return false;
    }
    now.current.settings = next;
    setSettings(next);
    return true;
  }, []);

  const setCalendar = useCallback(async (on: boolean) => {
    if (!(await updateSettings({ calendar: on }))) return;
    setCalendarError('');
    queueAll();
  }, [updateSettings, queueAll]);

  const setBudget = useCallback(async (budgetCents: number | undefined) => {
    if (await updateSettings({ budgetCents })) notify(budgetCents === undefined ? 'Budget removed.' : 'Budget saved.');
  }, [updateSettings]);

  const value = useMemo(
    () => ({ list, today, connection, dispatch, dialog, open, notice, notify, budgetCents: settings.budgetCents, setBudget, calendarOn: settings.calendar, setCalendar, retryCalendar: queueAll, calendarBusy, calendarError }),
    [list, today, connection, dispatch, dialog, open, notice, settings, setBudget, setCalendar, queueAll, calendarBusy, calendarError],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const calendarAvailable = hosted;

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
