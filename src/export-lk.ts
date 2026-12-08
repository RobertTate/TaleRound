import { gzipSync, strToU8 } from 'fflate';
import { kindOf, storyPages, type Linker, type Page } from './story-pages';
import type { Story } from './types';

/* ================= export a story as a LegendKeeper project file (.lk) =================
   A .lk file is gzipped JSON: a flat list of "resources" (pages), each with an id, a parentId (which nests it),
   a pos (its place among its siblings: LegendKeeper sorts siblings by it) and one document holding its text
   as ProseMirror nodes. Links are mentions, by page id. LegendKeeper gives every page a fresh id on import and
   updates the mentions to match, so ours only need to be unique within the file.
   The format isn't documented: this follows what LegendKeeper's own export wrote (file version 1, schema 1).
   Its exports also carry a "hash"; LegendKeeper accepts files without one, so we leave it out. */
export const LK_EXT = '.lk';

type PMNode = { type: string; attrs?: Record<string, unknown>; content?: PMNode[]; text?: string; marks?: { type: string; attrs: Record<string, never> }[] };

// a page's icon, by what kind of page it is
const ICONS: Record<string, string> = {
  story: 'fas fa-book', act: 'fas fa-bookmark', beat: 'fas fa-dot-circle', scene: 'fas fa-film',
  subs: 'fas fa-code-branch', sub: 'fas fa-code-branch', sb: 'fas fa-dot-circle', cast: 'fas fa-users', char: 'fas fa-user',
};

// links travel through the page text as  \u0001key\u0002label\u0003  until they become mentions
const LINK = /\u0001([^\u0002]*)\u0002([^\u0003]*)\u0003/;
const INLINE = /(\u0001[^\u0002]*\u0002[^\u0003]*\u0003|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/;

// sibling positions that sort in order as plain strings: a, b, … z (or aa, ab, … for longer lists)
export function positions(n: number): string[] {
  let width = 1; while (26 ** width < n) width++;
  return Array.from({ length: n }, (_, i) => { let s = ''; for (let w = 0, x = i; w < width; w++, x = Math.floor(x / 26)) s = String.fromCharCode(97 + (x % 26)) + s; return s; });
}

export function lkProject(story: Story, now = new Date()): any {
  const root = storyPages(story, want => want.replace(/\s+/g, ' ').trim() || 'Untitled');
  const taken = new Set<string>();
  // LegendKeeper's own IDs always start with a letter (none of 81 in a real export began with a digit).
  const ALNUM = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const newId = () => { let id; do id = Array.from({ length: 8 }, (_, i) => ALNUM[Math.floor(Math.random() * (i ? 36 : 26))]).join(''); while (taken.has(id)); taken.add(id); return id; };
  const pages: Record<string, { page: Page; id: string }> = {};
  const index = (p: Page) => { pages[p.key] = { page: p, id: newId() }; p.kids.forEach(index); };
  index(root);

  /* ---------- page text → ProseMirror nodes ---------- */
  const inline = (s: string): PMNode[] => s.split(INLINE).filter(Boolean).map(part => {
    const link = part.match(LINK);
    if (link) {
      const t = pages[link[1]];
      if (!t) return { type: 'text', text: link[2] };
      return { type: 'mention', attrs: { id: t.id, text: t.page.title, alias: link[2] === t.page.title ? '' : link[2], accessLevel: '', userType: '', documentId: '', showIcon: false } };
    }
    if (/^\*\*[^*]+\*\*$/.test(part)) return { type: 'text', text: part.slice(2, -2), marks: [{ type: 'strong', attrs: {} }] };
    if (/^\*[^*]+\*$/.test(part)) return { type: 'text', text: part.slice(1, -1), marks: [{ type: 'em', attrs: {} }] };
    return { type: 'text', text: part };
  });
  const para = (s: string): PMNode => ({ type: 'paragraph', content: inline(s) });
  const blocks = (text: string): PMNode[] => {
    const ls = text.split('\n'), out: PMNode[] = [];
    for (let i = 0; i < ls.length;) {
      const l = ls[i];
      if (!l.trim()) { i++; continue; }
      let m: RegExpMatchArray | null;
      if ((m = l.match(/^(#{1,3}) (.*)$/))) { out.push({ type: 'heading', attrs: { level: m[1].length }, content: inline(m[2]) }); i++; continue; }
      if (/^>/.test(l)) {
        const inner: string[] = [];
        while (i < ls.length && /^>/.test(ls[i])) inner.push(ls[i++].replace(/^> ?/, ''));
        out.push({ type: 'blockquote', content: blocks(inner.join('\n')) });
        continue;
      }
      const bullet = /^- /, numbered = /^\d+\. /;
      const kind = bullet.test(l) ? bullet : numbered.test(l) ? numbered : null;
      if (kind) {
        const items: PMNode[] = [];
        while (i < ls.length && kind.test(ls[i])) {
          const item: PMNode = { type: 'listItem', content: [para(ls[i++].replace(kind, ''))] };
          const sub: PMNode[] = [];
          while (i < ls.length && /^ {2,}- /.test(ls[i])) sub.push({ type: 'listItem', content: [para(ls[i++].replace(/^ +- /, ''))] });
          if (sub.length) item.content!.push({ type: 'bulletList', content: sub });
          items.push(item);
        }
        out.push(kind === bullet ? { type: 'bulletList', content: items } : { type: 'orderedList', attrs: { start: 1 }, content: items });
        continue;
      }
      out.push(para(l.trim())); i++;
    }
    return out.filter(n => n.type !== 'paragraph' || n.content!.length);
  };

  /* ---------- the pages ---------- */
  const L: Linker = (key, text) => `\u0001${key}\u0002${text || pages[key]?.page.title || key}\u0003`;
  const stamp = now.toISOString();
  const subColour = (key: string) => key.startsWith('sub-') ? story.subs.find(sp => 'sub-' + sp.id === key)?.col
    : key.startsWith('sb-') ? story.subs.find(sp => sp.beats.some(x => 'sb-' + x.id === key))?.col : undefined;
  const resources: any[] = [];
  const emit = (p: Page, parentId: string, pos: string) => {
    const { id } = pages[p.key], docId = newId();
    resources.push({
      schemaVersion: 1, aliases: [],
      documents: [{
        id: docId, createdAt: stamp, updatedAt: stamp, locatorId: 'document:' + docId, name: 'Main', type: 'page',
        isHidden: false, isFirst: true, transforms: [], sources: [], pos: 'a',
        content: { type: 'doc', content: blocks(p.body(L)) },
      }],
      iconColor: subColour(p.key) || '#FFFFFF', iconGlyph: ICONS[kindOf(p.key)] || 'fas fa-file', iconShape: 'pin-icon',
      id, isHidden: false, isLocked: false, name: p.title, parentId, pos,
      properties: [], showPropertyBar: false, tags: [],
    });
    const ps = positions(p.kids.length);
    p.kids.forEach((k, i) => emit(k, id, ps[i]));
  };
  emit(root, newId(), 'a');   // the top page's parent isn't in the file: LegendKeeper puts it where you import
  return { version: 1, exportId: newId(), exportedAt: stamp, resources, calendars: [], resourceCount: resources.length };
}

export const exportLegendKeeper = (story: Story): Uint8Array => gzipSync(strToU8(JSON.stringify(lkProject(story))));
