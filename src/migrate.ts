import { ACTS, BEATS } from './template';
import type { Story } from './types';

/* ================= saved stories: schema versions, and the steps between them =================
   Every saved or exported story records the schema version it was written in. Loading runs each
   step from that version up to SCHEMA, so old saves keep opening as the shape of a story changes.
   To change the shape: bump SCHEMA, and add a step from the old number that updates a story in place. */
export const SCHEMA = 1;

const arr = (v: any) => (Array.isArray(v) ? v : []);
const str = (v: any, d = '') => (typeof v === 'string' ? v : d);

const STEPS: Record<number, (s: any) => any> = {
  // 0 → 1: anything saved before versions existed (the v0.1 and v0.2 prototypes). Fill in what's missing.
  0: s => {
    s.title = str(s.title, 'Untitled journey');
    s.acts = ACTS.map((_, i) => ({ head: str(s.acts?.[i]?.head), notes: str(s.acts?.[i]?.notes) }));
    const beats = s.beats || {};
    s.beats = {};
    for (const b of BEATS) {
      const d = beats[b.k] || {};
      s.beats[b.k] = { ...d, text: str(d.text), notes: str(d.notes), next: str(d.next), scenes: arr(d.scenes), cast: arr(d.cast) };
    }
    s.chars = arr(s.chars);
    s.subs = arr(s.subs);
    for (const sp of s.subs) {
      sp.beats = arr(sp.beats);
      // older saves placed a subplot beat at a single angle: give it a stretch of time
      for (const x of sp.beats) {
        if (x.s == null) { x.s = Math.max(0, (x.a || 0) - 8); x.e = Math.min(360, (x.a || 0) + 8); delete x.a; }
        x.scenes = arr(x.scenes); x.cast = arr(x.cast);
      }
    }
    return s;
  },
};

export const looksLikeStory = (r: any) => !!r && typeof r === 'object' && !!r.beats && typeof r.beats === 'object';

// bring a story saved in schema `from` up to the current one (a copy: the original is left alone)
export function migrate(raw: any, from = 0): Story {
  if (!looksLikeStory(raw)) throw new Error("This isn't a TaleRound story.");
  if (!(from >= 0) || from > SCHEMA) throw new Error('This story was saved by a newer version of TaleRound. Update and try again.');
  let s = structuredClone(raw);
  for (let v = from; v < SCHEMA; v++) s = STEPS[v](s);
  return s;
}

/* ---------- the .taleround file: one story, with its schema version ---------- */
export const FILE_EXT = '.taleround';
export function toFile(story: Story) {
  return JSON.stringify({ format: 'taleround', schema: SCHEMA, exported: new Date().toISOString(), story }, null, 1);
}
// also takes a bare story (what the prototypes kept in localStorage)
export function fromFile(text: string): Story {
  let o: any;
  try { o = JSON.parse(text); } catch { throw new Error("This file isn't a TaleRound story (it isn't valid JSON)."); }
  if (o && o.format === 'taleround') return migrate(o.story, o.schema);
  return migrate(o, 0);
}
