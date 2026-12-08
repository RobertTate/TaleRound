# TaleRound

A zoomable, circular story-outlining tool built on a 16-beat Hero's Journey:
four acts of four beats, archetype masks for the cast, and subplots as inner rings.

## Run it

Needs Node 26 (pinned in `.node-version`; with fnm it switches automatically).

```
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then build a static site into dist/
npm run typecheck
npm test           # story logic, label, storage, migration and export tests (vitest)
```

## Layout

- `index.html` — the page shell (top bar, map, sidebars)
- `src/` — vanilla TypeScript modules, no framework
  - `main.ts` — starts the app
  - `types.ts` — the shapes of the template and the story
  - `template.ts` — the fixed acts, beats and archetype masks
  - `store.ts` — the open story in memory, and undo; `sample.ts` — the sample story
  - `library.ts` — your stories: opening, autosave, new, delete, export and import
  - `storage.ts` — the `StoryStore` interface, with IndexedDB and in-memory versions
  - `migrate.ts` — schema versions, the steps between them, and the `.taleround` file format
  - `model.ts` — questions about the story (who's in a beat, what runs alongside it)
  - `camera.ts` — zoom, pan and the geometry of the circle
  - `render.ts` + `patch.ts` — draw the map, patching the SVG so things fade in and out
  - `labels.ts` — which side of its point a label sits on, and which side of a subplot ring it takes
  - `vis.ts` — what shows when (hover, focus, the Show menu); `peek.ts` — hover highlights
  - `zones.ts` — what the mouse is pointing at
  - `panel.ts` — the right-hand sidebar; `timeline.ts` — the left-hand timeline
  - `input-map.ts`, `input-panel.ts`, `input-bar.ts`, `input-stories.ts` — mouse, keyboard and files
  - `story-pages.ts` — a story as a tree of pages, for exporting; `export-lk.ts` — as a LegendKeeper
    `.lk` file; `export-md.ts` — as Markdown pages (for Obsidian; not on a menu yet)
  - `style.css`
- `reference/` — the single-file prototypes, kept unchanged as the behaviour reference
  (`v0.2.html` is what the module version was checked against)

The types are loose for now (`strict` is off): the code was moved from the single
file as it was, and will be tightened module by module.

## Saving

Stories are kept in IndexedDB in the browser (database `taleround`), written about 300 ms
after each change. Each record carries its schema version; loading runs the steps in
`src/migrate.ts` from that version up to the current one. To change the shape of a story,
bump `SCHEMA` and add a step. A `.taleround` file is the same: one story plus its schema version.
