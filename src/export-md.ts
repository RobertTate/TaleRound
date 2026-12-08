import { storyPages, type Linker, type Page } from './story-pages';
import type { Story } from './types';

/* ================= export a story as nested Markdown pages, for Obsidian (and other Markdown wikis) =================
   Each page of the story (see story-pages.ts) is a .md file; a page with pages under it also gets a folder for them.
   Links are [[wiki links]] by page name, so names are kept unique.
   (Notion was tried and dropped: its importer always makes a folder and the file for it two separate pages.
    LegendKeeper gets its own .lk export, which keeps pages in order: see export-lk.ts.)
   layout 'beside': Page.md sits next to its folder Page/.
   layout 'inside': Page.md sits inside its folder Page/ (a "folder note").   */
export type Layout = 'beside' | 'inside';
export type Files = Record<string, string>;   // path in the zip → contents

// "&" becomes "and": LegendKeeper doesn't resolve a [[link]] to a page whose name has an "&" in it
const safe = (s: string) => s.replace(/\s*&\s*/g, ' and ').replace(/[\/:*?"<>|#^[\]]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 90) || 'Untitled';

export function exportMarkdown(story: Story, layout: Layout): Files {
  // page names double as file names, and (for wiki links) have to be unique across the whole story
  const used = new Set<string>();
  const name = (want: string) => { let n = safe(want), i = 2; while (used.has(n.toLowerCase())) n = `${safe(want)} (${i++})`; used.add(n.toLowerCase()); return n; };
  const root = storyPages(story, name);

  /* ---------- where each page goes ---------- */
  const pathOf = new Map<Page, string>(), byKey: Record<string, Page> = {};
  const place = (n: Page, dir: string) => {
    byKey[n.key] = n;
    pathOf.set(n, n.kids.length && layout === 'inside' ? `${dir}${n.title}/${n.title}.md` : `${dir}${n.title}.md`);
    for (const k of n.kids) place(k, `${dir}${n.title}/`);
  };
  place(root, '');

  /* ---------- links, then the files ---------- */
  const files: Files = {};
  const L: Linker = (key, text) => {
    const t = byKey[key]; if (!t) return text || key;
    const label = text || t.title;
    return label === t.title ? `[[${t.title}]]` : `[[${t.title}|${label}]]`;
  };
  const emit = (n: Page) => { files[pathOf.get(n)!] = n.body(L).trim() + '\n'; n.kids.forEach(emit); };
  emit(root);
  return files;
}
