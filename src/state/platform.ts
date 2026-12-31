// Where data lives and what the page may do. Hosted on claude.ai the app uses its private
// synced database, the owner's Google Calendar and file saving. Run anywhere else
// (npm run dev) it falls back to this browser's localStorage.
import { restore } from '../domain/saved';
import type { Subscription } from '../domain/types';

interface Snap { id: string; data(): Record<string, unknown> | undefined }
interface Doc { set(data: object): Promise<void>; delete(): Promise<void>; onSnapshot(next: (s: Snap) => void, error: (e: unknown) => void): () => void }
interface Db {
  doc(path: string): Doc;
  collection(path: string): { onSnapshot(next: (s: { docs: Snap[]; metadata: { fromCache: boolean } }) => void, error: (e: unknown) => void): () => void };
}
export interface Mcp { callTool(server: string, tool: string, input: object): Promise<{ payload?: unknown; content: { type: string; text?: string }[] }> }
export interface Downloads { save(file: { filename: string; data: string }): Promise<unknown> }
interface Hot { data?: unknown; ready?(fn: (data: unknown) => void): void; snapshot(fn: () => unknown): void }

declare global {
  interface Window { claude?: { use(name: string): Promise<unknown>; hot?: Hot } }
}

export const hosted = () => Boolean(window.claude?.use);
export const capability = async <T,>(name: string) => ((await window.claude?.use(name)) ?? null) as T | null;

export interface Settings { calendar: boolean; budgetCents?: number }

function readSettings(value: Record<string, unknown> | undefined): Settings {
  const budget = value?.budgetCents;
  return { calendar: value?.calendar === true, ...(typeof budget === 'number' && budget > 0 && { budgetCents: budget }) };
}

export interface Backend {
  /** `confirmed` is false while the list may be an older copy kept on this device. */
  subscribe(onList: (list: Subscription[], confirmed: boolean) => void, onSettings: (s: Settings) => void, onError: () => void): () => void;
  save(id: string, value: Subscription | null): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
}

const plans = (values: unknown[]) => restore(values) ?? [];

function cloud(db: Db): Backend {
  return {
    subscribe(onList, onSettings, onError) {
      const stops = [
        db.collection('subscriptions').onSnapshot((snap) => onList(plans(snap.docs.map((d) => d.data())), !snap.metadata.fromCache), onError),
        db.doc('settings/main').onSnapshot((snap) => onSettings(readSettings(snap.data())), onError),
      ];
      return () => stops.forEach((stop) => stop());
    },
    save: (id, value) => (value ? db.doc(`subscriptions/${id}`).set(value) : db.doc(`subscriptions/${id}`).delete()),
    saveSettings: (s) => db.doc('settings/main').set(s),
  };
}

const KEY = 'subscription-tracker:v1';

function local(): Backend {
  let list: Subscription[] = [];
  let settings: Settings = { calendar: false };
  let emit = () => {};
  try {
    list = plans(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
    settings = { ...readSettings(JSON.parse(localStorage.getItem(`${KEY}:settings`) ?? '{}')), calendar: false };
  } catch {
    // Broken or blocked storage: start empty.
  }
  return {
    subscribe(onList, onSettings) {
      emit = () => onList(list, true);
      onSettings(settings);
      emit();
      return () => { emit = () => {}; };
    },
    async save(id, value) {
      const next = list.filter((s) => s.id !== id);
      if (value) next.push(value);
      localStorage.setItem(KEY, JSON.stringify(next));
      list = next;
      emit();
    },
    async saveSettings(s) {
      localStorage.setItem(`${KEY}:settings`, JSON.stringify(s));
      settings = s;
    },
  };
}

export async function connect(): Promise<Backend | null> {
  if (!hosted()) return local();
  const db = await capability<Db>('db');
  // Never fall back to browser storage here: plans saved there would look synced but be lost.
  return db && cloud(db);
}
