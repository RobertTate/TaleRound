import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SCHEMA, fromFile, migrate, toFile } from './migrate';
import { IdbStore, MemoryStore, type StoryStore } from './storage';
import { BEATS } from './template';

// a save the way the v0.2 prototype wrote it to localStorage: no schema version, a subplot beat at a single angle
// (the oldest form), another without scenes or a cast, one act and one beat missing
function legacySave(): any {
  const beats: any = {};
  for (const b of BEATS.slice(1)) beats[b.k] = { text: '', notes: '', next: '', scenes: [], cast: [] };
  beats.aid.text = 'A wizard arrives';
  return {
    title: 'Old story',
    acts: [{ head: 'Act one', notes: '' }, { head: '', notes: '' }, { head: '', notes: '' }],
    beats,
    chars: [{ id: 'xa', name: 'Frodo', arch: 'hero', notes: '' }],
    subs: [{ id: 'xs', name: 'Sub', lead: '', col: '#0c8599', notes: '', beats: [
      { id: 'xb1', k: 'call', a: 50, text: 'single angle', notes: '', next: '' },
      { id: 'xb2', k: 'ordeal', s: 160, e: 186, text: 'no scenes', notes: '', next: '' },
    ] }],
  };
}

describe('migrate', () => {
  it('brings an unversioned save up to the current shape', () => {
    const s = migrate(legacySave(), 0);
    expect(s.acts).toHaveLength(4);
    expect(s.acts[0].head).toBe('Act one');
    expect(Object.keys(s.beats)).toHaveLength(16);
    expect(s.beats.call).toEqual({ text: '', notes: '', next: '', scenes: [], cast: [] });   // the missing beat is filled in
    expect(s.beats.aid.text).toBe('A wizard arrives');
    const [x1, x2] = s.subs[0].beats;
    expect([x1.s, x1.e, 'a' in x1]).toEqual([42, 58, false]);   // a single angle becomes a stretch of time
    expect([x2.s, x2.e]).toEqual([160, 186]);
    expect(x2.scenes).toEqual([]); expect(x2.cast).toEqual([]);
  });
  it("leaves the original alone", () => {
    const raw = legacySave(); migrate(raw, 0);
    expect(raw.subs[0].beats[0].a).toBe(50);
  });
  it('turns away things that are not stories, and stories from a newer version', () => {
    expect(() => migrate({ hello: 1 }, 0)).toThrow(/isn't a TaleRound story/);
    expect(() => migrate(migrate(legacySave(), 0), SCHEMA + 1)).toThrow(/newer version/);
  });
});

describe('the .taleround file', () => {
  it('round-trips a story', () => {
    const s = migrate(legacySave(), 0);
    const text = toFile(s);
    expect(JSON.parse(text)).toMatchObject({ format: 'taleround', schema: SCHEMA });
    expect(fromFile(text)).toEqual(s);
  });
  it('also takes a bare older save', () => {
    expect(fromFile(JSON.stringify(legacySave())).subs[0].beats[0].s).toBe(42);
  });
  it('explains a file that is not JSON', () => {
    expect(() => fromFile('not json')).toThrow(/isn't valid JSON/);
  });
});

// the same behaviour from every kind of store
const stores: [string, () => Promise<StoryStore>][] = [
  ['IndexedDB', () => IdbStore.open('test', new IDBFactory())],
  ['memory', async () => new MemoryStore()],
];
describe.each(stores)('%s store', (_, make) => {
  it('saves, lists newest first, loads and removes', async () => {
    const st = await make(), a = migrate(legacySave(), 0), b = { ...migrate(legacySave(), 0), title: 'Second' };
    await st.save('a', a);
    await st.save('b', b);
    expect((await st.list()).map(m => [m.id, m.title])).toEqual([['b', 'Second'], ['a', 'Old story']]);
    expect(await st.load('a')).toEqual(a);
    await st.save('a', { ...a, title: 'Edited' });   // editing moves it to the top, and keeps when it was created
    const list = await st.list();
    expect(list.map(m => m.title)).toEqual(['Edited', 'Second']);
    expect(list[0].created).toBeLessThanOrEqual(list[0].updated);
    await st.remove('b');
    expect((await st.list()).map(m => m.id)).toEqual(['a']);
    expect(await st.load('b')).toBeNull();
  });
  it('keeps preferences', async () => {
    const st = await make();
    expect(await st.getPref('lastOpened')).toBeUndefined();
    await st.setPref('lastOpened', 'a');
    expect(await st.getPref('lastOpened')).toBe('a');
  });
});

describe('IndexedDB store', () => {
  it('migrates what it loads, and survives reopening', async () => {
    const factory = new IDBFactory();
    const st = await IdbStore.open('reopen', factory);
    await st.save('a', migrate(legacySave(), 0));
    const again = await IdbStore.open('reopen', factory);
    expect((await again.load('a'))!.title).toBe('Old story');
  });
});
