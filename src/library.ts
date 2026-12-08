import { exportLegendKeeper, LK_EXT } from './export-lk';
import { toast } from './helpers';
import { FILE_EXT, fromFile, migrate, toFile } from './migrate';
import { renderPanel } from './panel';
import { sample } from './sample';
import { sel } from './selection';
import { IdbStore, MemoryStore, type StoryMeta, type StoryStore } from './storage';
import { blank, setStory, story, undoStack } from './store';
import type { Story } from './types';

/* ================= your stories: which one is open, saving it as you go, and the list of the rest ================= */
let store: StoryStore;
export let currentId = '';
export let stories: StoryMeta[] = [];                              // most recently edited first
export let durability: 'persisted' | 'best-effort' | 'memory' = 'best-effort';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// where the prototypes kept their one story
const LEGACY_KEYS = ['taleround.story.v1', 'storyloom.hj.v1'];

export async function initLibrary() {
  try { store = await IdbStore.open(); }
  catch { store = new MemoryStore(); durability = 'memory'; }
  if (durability !== 'memory' && navigator.storage?.persist) {
    // ask the browser not to clear our stories when space runs low (it may say no; they're still saved)
    try { durability = (await navigator.storage.persisted()) || (await navigator.storage.persist()) ? 'persisted' : 'best-effort'; } catch { /* keep best-effort */ }
  }
  stories = await store.list();
  if (!stories.length) {
    // first visit: bring over a story saved by an earlier version, or start with the sample
    for (const k of LEGACY_KEYS) {
      try { const raw = JSON.parse(localStorage.getItem(k) || 'null'); if (raw) { await store.save(newId(), migrate(raw, 0)); localStorage.removeItem(k); } } catch { /* skip it */ }
    }
    if (!(await store.list()).length) await store.save(newId(), sample());
    stories = await store.list();
  }
  const last = await store.getPref('lastOpened');
  await openStory(stories.some(m => m.id === last) ? last : stories[0].id);
}

// open a story (the one you were editing is saved first); undo starts afresh
export async function openStory(id: string) {
  await flush();
  const s = await store.load(id);
  if (!s) throw new Error('That story is gone.');
  currentId = id; setStory(s); undoStack.length = 0;
  await store.setPref('lastOpened', id);
}

/* ---------- saving: every change marks the story dirty; it's written a moment after you stop ---------- */
let timer = 0, dirty = false, writing: Promise<void> = Promise.resolve();
export function scheduleSave() { dirty = true; clearTimeout(timer); timer = window.setTimeout(flush, 300); }
export function flush(): Promise<void> {
  clearTimeout(timer);
  if (!dirty) return writing;
  dirty = false;
  const id = currentId, snapshot = structuredClone(story);
  writing = writing.then(async () => {
    try {
      const m = await store.save(id, snapshot);
      stories = [m, ...stories.filter(x => x.id !== id)];
      if (sel && sel.t === 'stories') renderPanel();
    } catch (e) { toast(`Couldn't save: ${(e as Error).message}`, false); }
  });
  return writing;
}
// don't lose the last few keystrokes when the tab is hidden or closed
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
addEventListener('pagehide', () => { flush(); });

/* ---------- making, removing, moving stories in and out ---------- */
export async function createStory(s: Story) {
  await flush();
  const id = newId(); await store.save(id, s);
  stories = await store.list();
  await openStory(id);
}
export async function deleteStory(id: string) {
  if (id === currentId) { clearTimeout(timer); dirty = false; await writing; }
  await store.remove(id);
  stories = await store.list();
  if (id !== currentId) return;
  if (stories.length) await openStory(stories[0].id);
  else await createStory(blank());
}

// as a .taleround file (to bring back into TaleRound), or a LegendKeeper project file
export type ExportAs = 'taleround' | 'lk';
export async function exportStory(id: string, as: ExportAs = 'taleround') {
  await flush();
  const s = id === currentId ? story : await store.load(id);
  if (!s) return;
  const name = (s.title || 'story').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) || 'story';
  const blob = as === 'lk'
    ? new Blob([exportLegendKeeper(s) as BlobPart], { type: 'application/gzip' })
    : new Blob([toFile(s)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name + (as === 'lk' ? LK_EXT : FILE_EXT) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// a .taleround file (or an older bare save) becomes a new story, and opens
export async function importFile(file: File) {
  const s = fromFile(await file.text());
  await createStory(s);
  return s;
}
