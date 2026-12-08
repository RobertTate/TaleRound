import { ACTS, ARCH, BEATS, BK, KINDS } from './template';
import type { Story, SubBeat, Subplot } from './types';

/* ================= a story as a tree of pages, for the exports =================
   The story, its acts, their beats, their scenes; subplots and their beats; the cast and each character.
   Each page has a title and its text in a small Markdown subset (# headings, paragraphs, - and 1. lists with
   one nested level, > quotes, **bold**, *italic*). Links to other pages come from the exporter's Linker,
   so the exporter decides how they are written (export-lk.ts writes LegendKeeper mentions). */
export interface Page { key: string; title: string; kids: Page[]; body: (L: Linker) => string }
export type Linker = (key: string, text?: string) => string;
// what kind of page a key is: 'story', 'act', 'beat', 'scene', 'subs', 'sub', 'sb', 'cast', 'char'
export const kindOf = (key: string) => key.split('-')[0];

const two = (n: number) => String(n).padStart(2, '0');
const lines = (...xs: (string | false | null | undefined)[]) => xs.filter(x => x !== false && x != null).join('\n');
const quote = (s: string) => s.split('\n').map(l => '> ' + l).join('\n');
const section = (title: string, body: string) => (body.trim() ? `\n\n## ${title}\n\n${body}` : '');
const linkWord = (v: string) => (v === 'therefore' ? '**therefore**' : v === 'but' ? '**but**' : '*and then?*');
const worldOf = (a: number) => (a > 270 || a < 90 ? 'The Known' : 'The Unknown');
const selfOf = (a: number) => (a < 180 ? 'The Old Self' : 'The New Self');

// `name` turns a wanted title into the page's title (an export may need them unique, or file-safe)
export function storyPages(story: Story, name: (want: string) => string): Page {
  const chars = story.chars, ch = (id: string) => chars.find(c => c.id === id);
  const during = (x: SubBeat) => BEATS.filter(b => b.s < x.e - 0.01 && b.e > x.s + 0.01);
  /* ---------- the tree of pages ---------- */
  const storyKey = 'story', castKey = 'cast', subsKey = 'subs';
  const actKey = (i: number) => 'act-' + i, beatKey = (k: string) => 'beat-' + k, sceneKey = (id: string) => 'scene-' + id;
  const subKey = (id: string) => 'sub-' + id, sbKey = (id: string) => 'sb-' + id, charKey = (id: string) => 'char-' + id;
  const titles: Record<string, string> = {};
  const T = (key: string, want: string) => (titles[key] = name(want));

  // scenes are numbered: most wikis list subpages A–Z, and this keeps them in story order
  const sceneTitle = (s: { title: string }, j: number) => `${j + 1} · ${s.title || "Untitled scene"}`;
  T(storyKey, story.title || 'Untitled journey');
  ACTS.forEach((A, i) => T(actKey(i), `${A.n} · ${A.name}`));
  BEATS.forEach(b => T(beatKey(b.k), `${two(b.i + 1)} · ${b.n}`));
  BEATS.forEach(b => story.beats[b.k].scenes.forEach((s, j) => T(sceneKey(s.id), sceneTitle(s, j))));
  if (story.subs.length) T(subsKey, 'Subplots');
  story.subs.forEach(sp => { T(subKey(sp.id), sp.name || 'Untitled subplot');
    sp.beats.forEach(x => { T(sbKey(x.id), `${sp.name} · ${BK[x.k].n}`); x.scenes.forEach((s, j) => T(sceneKey(s.id), sceneTitle(s, j))); }); });
  T(castKey, 'Cast & archetypes');
  chars.forEach(C => T(charKey(C.id), C.name || 'Unnamed'));

  const who = (cast: { c: string; m: string }[], L: Linker) => cast.map(x => { const C = ch(x.c); if (!C) return '';
    const shifted = x.m !== C.arch ? ` (usually ${ARCH[C.arch].n})` : '';
    return `- ${L(charKey(C.id))} as **${ARCH[x.m].n}**${shifted}`; }).filter(Boolean).join('\n');
  const notes = (n: string) => section('Notes', n || '');

  const sceneNode = (s: { id: string; title: string; notes: string }, ownerKey: string, list: { id: string }[], j: number): Page => ({
    key: sceneKey(s.id), title: titles[sceneKey(s.id)], kids: [],
    body: L => lines(`# ${titles[sceneKey(s.id)]}`, '',
      `Scene ${j + 1} of ${list.length} in ${L(ownerKey)}`,
      list.length > 1 && '',
      j > 0 && `- ← Before: ${L(sceneKey(list[j - 1].id))}`,
      j < list.length - 1 && `- → After: ${L(sceneKey(list[j + 1].id))}`) + notes(s.notes),
  });

  const beatNode = (b: typeof BEATS[number]): Page => {
    const d = story.beats[b.k], prev = BEATS[b.i - 1], next = BEATS[b.i + 1], mir = b.mir && BK[b.mir];
    const along = story.subs.flatMap(sp => sp.beats.filter(x => during(x).includes(b)).map(x => ({ sp, x })));
    return {
      key: beatKey(b.k), title: titles[beatKey(b.k)],
      kids: d.scenes.map((s, j) => sceneNode(s, beatKey(b.k), d.scenes, j)),
      body: L => lines(`# ${titles[beatKey(b.k)]}`, '',
        `Beat ${b.i + 1} of 16 in ${L(actKey(b.act))} · ${worldOf(b.a)} · ${selfOf(b.a)}`) +
        section('What happens', d.text || '*Not written yet.*') +
        section('Scenes', d.scenes.map((s, j) => `${j + 1}. ${L(sceneKey(s.id))}`).join('\n')) +
        section("Who's here", who(d.cast, L)) +
        section('Where it sits', lines(
          prev ? `- ← ${L(beatKey(prev.k))}, ${linkWord(story.beats[prev.k].next)} this` : '- ← The journey opens here.',
          next ? `- → ${linkWord(d.next)} ${L(beatKey(next.k))}` : '- → The circle closes here.')) +
        section('Also happening', along.map(({ sp, x }) => `- ${L(sbKey(x.id))}${x.text ? ': ' + x.text : ''}`).join('\n')) +
        notes(d.notes) +
        section('About this beat', quote([`**${b.g}**`, ...b.l].join('\n\n')) + (mir ? `\n\nMirrors ${L(beatKey(mir.k))}, across the circle.` : '')),
    };
  };

  const actNode = (i: number): Page => {
    const A = ACTS[i], a = story.acts[i], bs = BEATS.filter(b => b.act === i);
    return {
      key: actKey(i), title: titles[actKey(i)], kids: bs.map(beatNode),
      body: L => lines(`# ${titles[actKey(i)]}`, '', `Act ${i + 1} of 4 in ${L(storyKey)}`) +
        section("What's true for the hero", a.head || '*Not written yet.*') +
        section('Beats', bs.map((b, j) => { const d = story.beats[b.k];
          return lines(`${b.i + 1}. ${L(beatKey(b.k))}${d.text ? ': ' + d.text : ''}`, j < bs.length - 1 && `   - ${linkWord(d.next)}`); }).join('\n')) +
        notes(a.notes) + section('About this act', quote(A.guide)),
    };
  };

  const sbNode = (sp: Subplot, x: SubBeat, j: number): Page => {
    const b = BK[x.k], dur = during(x), px = sp.beats[j - 1], nx = sp.beats[j + 1];
    return {
      key: sbKey(x.id), title: titles[sbKey(x.id)],
      kids: x.scenes.map((s, i) => sceneNode(s, sbKey(x.id), x.scenes, i)),
      body: L => lines(`# ${titles[sbKey(x.id)]}`, '',
        `Beat ${j + 1} of ${sp.beats.length} in ${L(subKey(sp.id))}. In its own journey, this is **${b.n}**.`) +
        section('What happens', x.text || '*Not written yet.*') +
        section('Happens during', dur.map(m => `- ${L(beatKey(m.k))}`).join('\n')) +
        section('Scenes', x.scenes.map((s, i) => `${i + 1}. ${L(sceneKey(s.id))}`).join('\n')) +
        section("Who's here", who(x.cast, L)) +
        section('Where it sits', lines(
          px ? `- ← ${L(sbKey(px.id))}, ${linkWord(px.next)} this` : '- ← This subplot opens here.',
          nx ? `- → ${linkWord(x.next)} ${L(sbKey(nx.id))}` : '- → This subplot resolves here.')) +
        notes(x.notes) + section('About this beat', quote(`**${b.g}**`)),
    };
  };
  const subNode = (sp: Subplot): Page => {
    const lead = ch(sp.lead);
    return {
      key: subKey(sp.id), title: titles[subKey(sp.id)], kids: sp.beats.map((x, j) => sbNode(sp, x, j)),
      body: L => lines(`# ${titles[subKey(sp.id)]}`, '', `A subplot of ${L(storyKey)}${lead ? `: ${L(charKey(lead.id))}'s journey` : ''}.`) +
        section('Its beats', sp.beats.map((x, j) => { const d = during(x);
          return lines(`${j + 1}. ${L(sbKey(x.id))}${x.text ? ': ' + x.text : ''} *(during ${d.length ? d.length === 1 ? d[0].n : `${d[0].n} → ${d[d.length - 1].n}` : '—'})*`,
            j < sp.beats.length - 1 && `   - ${linkWord(x.next)}`); }).join('\n')) +
        notes(sp.notes),
    };
  };

  const charNode = (C: typeof chars[number]): Page => {
    const main = BEATS.filter(b => story.beats[b.k].cast.some(x => x.c === C.id)).map(b => ({ at: b.s, key: beatKey(b.k), m: story.beats[b.k].cast.find(x => x.c === C.id)!.m }));
    const subs = story.subs.flatMap(sp => sp.beats.filter(x => x.cast.some(y => y.c === C.id)).map(x => ({ at: x.s, key: sbKey(x.id), m: x.cast.find(y => y.c === C.id)!.m })));
    const journey = [...main, ...subs].sort((p, q) => p.at - q.at);
    return {
      key: charKey(C.id), title: titles[charKey(C.id)], kids: [],
      body: L => lines(`# ${titles[charKey(C.id)]}`, '', `${KINDS[C.kind || 'person'].n} · usually wears the **${ARCH[C.arch].n}** mask · in ${L(castKey)}`) +
        section('Who they are', C.notes || '') +
        section('Their journey', journey.map(j => `- ${L(j.key)} as **${ARCH[j.m].n}**`).join('\n')),
    };
  };
  const castNode: Page = {
    key: castKey, title: titles[castKey], kids: chars.map(charNode),
    body: L => lines(`# ${titles[castKey]}`, '', `The cast of ${L(storyKey)}, and the archetype masks they wear. A mask isn't a person: anyone can put on another for a beat.`) +
      section('The cast', chars.map(C => `- ${L(charKey(C.id))}: ${ARCH[C.arch].n}${C.kind && C.kind !== 'person' ? ` (${KINDS[C.kind].n.toLowerCase()})` : ''}`).join('\n')) +
      section('The eight masks', Object.entries(ARCH).map(([k, A]) => {
        const wearers = [...new Set([...BEATS.flatMap(b => story.beats[b.k].cast), ...story.subs.flatMap(sp => sp.beats.flatMap(x => x.cast))].filter(x => x.m === k).map(x => x.c))].map(ch).filter(Boolean);
        return `### ${A.n}\n\n${A.d}\n\n${wearers.length ? 'Worn by ' + wearers.map(C => L(charKey(C!.id))).join(', ') : '*Nothing wears this mask yet.*'}`; }).join('\n\n')),
  };
  const subsNode: Page | null = story.subs.length ? {
    key: subsKey, title: titles[subsKey], kids: story.subs.map(subNode),
    body: L => lines(`# ${titles[subsKey]}`, '', `Smaller journeys that run alongside the main one in ${L(storyKey)}.`, '', story.subs.map(sp => `- ${L(subKey(sp.id))}`).join('\n')),
  } : null;

  const root: Page = {
    key: storyKey, title: titles[storyKey], kids: [...ACTS.map((_, i) => actNode(i)), ...(subsNode ? [subsNode] : []), castNode],
    body: L => lines(`# ${titles[storyKey]}`, '', 'A Hero\'s Journey in four acts and sixteen beats, outlined in TaleRound.') +
      section('The four acts', ACTS.map((_, i) => `- ${L(actKey(i))}${story.acts[i].head ? ': *' + story.acts[i].head + '*' : ''}`).join('\n')) +
      section('Subplots', story.subs.map(sp => { const lead = ch(sp.lead); return `- ${L(subKey(sp.id))}${lead ? ` (${lead.name})` : ''}, ${sp.beats.length} beats`; }).join('\n')) +
      section('Cast', `${L(castKey)}: ${chars.map(C => L(charKey(C.id))).join(', ')}`),
  };
  return root;
}
