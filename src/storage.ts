import { SCHEMA, migrate } from './migrate';
import type { Story } from './types';

/* ================= where stories are kept =================
   The app only talks to a StoryStore. Today that's IndexedDB in this browser; a server can slot in
   later behind the same interface. Stories go in with their schema version and come out migrated. */
export interface StoryMeta { id: string; title: string; created: number; updated: number }
export interface StoryStore {
  list(): Promise<StoryMeta[]>;                 // most recently edited first
  load(id: string): Promise<Story | null>;      // migrated to the current schema
  save(id: string, story: Story): Promise<StoryMeta>;
  remove(id: string): Promise<void>;
  getPref(key: string): Promise<any>;
  setPref(key: string, value: any): Promise<void>;
}
interface StoryRecord extends StoryMeta { schema: number; story: Story }

const metaOf = (r: StoryRecord): StoryMeta => ({ id: r.id, title: r.title, created: r.created, updated: r.updated });
const byRecent = (a: StoryMeta, b: StoryMeta) => b.updated - a.updated;
// save times only ever go up, so two saves in the same millisecond still list in the order they happened
let lastStamp = 0;
const stamp = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));
// a fresh record, or the old one updated (keeping when it was created)
function record(id: string, story: Story, old: StoryRecord | undefined): StoryRecord {
  const now = stamp();
  return { id, title: story.title, created: old ? old.created : now, updated: Math.max(now, old ? old.updated + 1 : 0), schema: SCHEMA, story };
}

/* ---------- IndexedDB ---------- */
const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, fail) => { r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, fail) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => fail(t.error); });

export class IdbStore implements StoryStore {
  constructor(private db: IDBDatabase) {}
  static async open(name = 'taleround', factory: IDBFactory = indexedDB): Promise<IdbStore> {
    const r = factory.open(name, 1);
    r.onupgradeneeded = () => {   // database version 1: one store of story records, one of preferences
      const db = r.result;
      if (!db.objectStoreNames.contains('stories')) db.createObjectStore('stories', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('prefs')) db.createObjectStore('prefs');
    };
    return new IdbStore(await req(r));
  }
  private os(name: string, mode: IDBTransactionMode = 'readonly') { const t = this.db.transaction(name, mode); return { t, s: t.objectStore(name) }; }
  async list() { const all: StoryRecord[] = await req(this.os('stories').s.getAll()); return all.map(metaOf).sort(byRecent); }
  async load(id: string) { const r: StoryRecord = await req(this.os('stories').s.get(id)); return r ? migrate(r.story, r.schema) : null; }
  async save(id: string, story: Story) {
    const { t, s } = this.os('stories', 'readwrite');
    const rec = record(id, story, await req(s.get(id)));
    s.put(rec); await done(t); return metaOf(rec);
  }
  async remove(id: string) { const { t, s } = this.os('stories', 'readwrite'); s.delete(id); await done(t); }
  async getPref(key: string) { return req(this.os('prefs').s.get(key)); }
  async setPref(key: string, value: any) { const { t, s } = this.os('prefs', 'readwrite'); s.put(value, key); await done(t); }
}

/* ---------- in memory: when the browser won't let us save (nothing survives a reload) ---------- */
export class MemoryStore implements StoryStore {
  private recs = new Map<string, StoryRecord>(); private prefs = new Map<string, any>();
  async list() { return [...this.recs.values()].map(metaOf).sort(byRecent); }
  async load(id: string) { const r = this.recs.get(id); return r ? migrate(r.story, r.schema) : null; }
  async save(id: string, story: Story) { const rec = record(id, structuredClone(story), this.recs.get(id)); this.recs.set(id, rec); return metaOf(rec); }
  async remove(id: string) { this.recs.delete(id); }
  async getPref(key: string) { return this.prefs.get(key); }
  async setPref(key: string, value: any) { this.prefs.set(key, value); }
}
