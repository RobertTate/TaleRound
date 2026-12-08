import { gunzipSync, strFromU8 } from 'fflate';
import { describe, expect, it, vi } from 'vitest';

// the sample story uses the store's id maker and blank story; give it those without the rest of the app
vi.mock('./store', async () => {
  const { ACTS, BEATS } = await import('./template');
  let n = 0;
  return {
    nid: () => 'n' + (n++).toString(36),
    blank: () => {
      const beats: any = {};
      BEATS.forEach(b => (beats[b.k] = { text: '', notes: '', next: '', scenes: [], cast: [] }));
      return { title: 'Untitled journey', acts: ACTS.map(() => ({ head: '', notes: '' })), beats, chars: [], subs: [] };
    },
  };
});
const { exportLegendKeeper, lkProject, positions } = await import('./export-lk');
const { sample } = await import('./sample');

const kids = (p: any, parent: any) => p.resources.filter((r: any) => r.parentId === parent.id).sort((a: any, b: any) => (a.pos < b.pos ? -1 : 1));
const nodes = (n: any): any[] => [n, ...(n.content || []).flatMap(nodes)];

describe('sibling positions', () => {
  it('sort in order as plain strings, however many there are', () => {
    for (const n of [1, 5, 26, 27, 700]) {
      const ps = positions(n);
      expect(ps).toHaveLength(n);
      expect([...ps].sort()).toEqual(ps);
      expect(new Set(ps).size).toBe(n);
    }
  });
});

describe('the .lk export', () => {
  const s = sample(), p = lkProject(s);
  const byName = (name: string) => p.resources.find((r: any) => r.name === name);
  const root = byName('The Lord of the Rings');

  it('has one page per part of the story, nested under the story', () => {
    expect(p.version).toBe(1);
    expect(p.resourceCount).toBe(p.resources.length);
    const ids = new Set(p.resources.map((r: any) => r.id));
    expect(ids.size).toBe(p.resources.length);
    // LegendKeeper's IDs are 8 lowercase letters/digits starting with a letter
    for (const r of p.resources) for (const id of [r.id, r.parentId, r.documents[0].id]) expect(id).toMatch(/^[a-z][a-z0-9]{7}$/);
    // every page but the story hangs off another page in the file
    expect(p.resources.filter((r: any) => !ids.has(r.parentId))).toEqual([root]);
    expect(p.hash).toBeUndefined();
  });

  it('keeps pages in story order', () => {
    expect(kids(p, root).map((r: any) => r.name)).toEqual(['Act 1 · The Call', 'Act 2 · The Ordeal', 'Act 3 · Transformation', 'Act 4 · Culmination', 'Subplots', 'Cast & archetypes']);
    expect(kids(p, byName('Act 2 · The Ordeal')).map((r: any) => r.name)).toEqual(['05 · Trials & Revelations', '06 · Last Minute Hope', '07 · Overcoming Inner Demons', '08 · The Defining Ordeal']);
    expect(kids(p, byName('Cast & archetypes')).map((r: any) => r.name)).toEqual(s.chars.map(C => C.name));
  });

  it('turns links into mentions of pages in the file', () => {
    const ids = new Set(p.resources.map((r: any) => r.id));
    const all = p.resources.flatMap((r: any) => nodes(r.documents[0].content));
    const mentions = all.filter((n: any) => n.type === 'mention');
    expect(mentions.length).toBeGreaterThan(100);
    expect(mentions.every((m: any) => ids.has(m.attrs.id))).toBe(true);
    expect(all.some((n: any) => n.type === 'text' && /[\u0001-\u0003]|\[\[|\*\*/.test(n.text))).toBe(false);
  });

  it('writes the page text as LegendKeeper nodes', () => {
    const act1 = byName('Act 1 · The Call').documents[0].content.content;
    expect(act1[0]).toEqual({ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Act 1 · The Call' }] });
    const beats = act1.find((n: any) => n.type === 'orderedList');
    expect(beats.content).toHaveLength(4);
    const first = beats.content[0];
    expect(first.content[0].content[0]).toMatchObject({ type: 'mention', attrs: { id: byName('01 · Call to Adventure').id, text: '01 · Call to Adventure' } });
    expect(first.content[1]).toEqual({ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'but', marks: [{ type: 'strong', attrs: {} }] }] }] }] });
    expect(act1.some((n: any) => n.type === 'blockquote')).toBe(true);
  });

  it('is gzipped JSON', () => {
    const back = JSON.parse(strFromU8(gunzipSync(exportLegendKeeper(s))));
    expect(back.resources).toHaveLength(p.resources.length);
  });
});
