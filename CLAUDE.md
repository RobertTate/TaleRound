# TaleRound: notes for Claude

The README covers what the app is, how to run it, and what each file in `src/` does. Read it first.
This file holds what the README doesn't: how to work in this repo.

## Running things

- Node 26 comes from fnm. In the Bash tool, put it on the path first:
  `export PATH="/c/Users/bobby/.fnm/node-versions/v26.14.0/installation:$PATH"`
- There is no Python on this machine. Write scratch scripts in Node (`.cjs`), and keep them in the scratchpad, not the repo.
- Before calling a change done, run `npm run typecheck`, `npm test` and `npm run build`.
- The dev server is the `taleround` entry in `.claude/launch.json` (Vite, port 5173). Start it with the preview tools, not Bash.
  To check a change in the real app, use the browser pane.

## How the code is written

- Plain TypeScript and DOM, no framework. Match the style of the file you're in.
  The older modules are dense, with many one-line functions. Newer ones (`storage.ts`, `migrate.ts`, `export-lk.ts`) are more spread out.
- Strict mode is on file by file: `scripts/check-strict.mjs` (run by `npm run typecheck`) fails on strict errors in any
  file not on its `NOT_YET` list. New files are strict. To move a file over, take it off the list and fix what it reports,
  without changing behaviour. Files still on the list are checked the old, loose way.
- Each module opens with a `/* ===== what this is ===== */` comment that says what it's for. Keep it accurate when the module changes.
- `reference/` holds the single-file prototypes. They are the behaviour reference: never edit them.
- To change the shape of a saved story, bump `SCHEMA` in `migrate.ts` and add a step. Old saves and `.taleround` files must still open.
- Modules that import `store.ts` pull in the whole app (DOM included). To test code that needs `nid`/`blank`/`sample`,
  mock `./store` the way `export-lk.test.ts` does, then import dynamically.

## Themes

- Colours for the app's chrome come from CSS variables, set per theme in `src/themes.css`. Don't write a colour
  straight into `style.css` or into SVG or HTML built in TS: use a variable (`var(--surface)`, `var(--ink)`, ...),
  adding one to every theme block if nothing fits. Text on a coloured fill (act, archetype or subplot colour) stays `#fff`.
- Act, archetype and subplot colours belong to the story (`template.ts`), not the theme, and are the same in every theme.
- A new theme is a block in `themes.css` (all the variables, plus any decoration, like Starry night's stars) and an
  entry in `THEMES` in `themes.ts`. A theme with a scene behind the map also goes in the "Decorated themes" selectors
  at the top of that part of `themes.css`. `themes.test.ts` checks every theme has a block. Flashy extras should be CSS only, and anything that moves should stop under
  `prefers-reduced-motion`.
- `index.html` has a tiny inline script that sets the theme before the page draws, so there's no flash. It repeats
  the storage key and the "auto" rule from `themes.ts`; change them together.

## Exports

- `story-pages.ts` builds one tree of pages for a story (titles, text, nesting). `export-lk.ts` turns it into a file.
- `export-lk.ts` writes a LegendKeeper `.lk` file (gzipped JSON). This is the one on the Export menus.
  The format isn't documented. What we know came from LegendKeeper's own exports and test imports:
  - LegendKeeper sorts sibling pages by `pos` (plain string order). It accepts files with no `hash` and gives pages fresh IDs on import.
  - Links are `mention` nodes that point at page IDs, so page names can contain "&".
  - Its IDs are 8 lowercase letters and digits, starting with a letter. Ours follow the same format.
  - On import it adds an empty "Main" tab to the top page. Large imports can take a while to appear.
  - `createdBy` is left out on purpose. If imports ever start failing, adding it back is the first thing to try.
- A Markdown (Obsidian) exporter was written and removed in 0.3.0, since nothing used it. It's in git history if wanted.
- Notion was tried and dropped: its importer always splits a page from its sub-pages. Don't suggest it again
  unless the user brings it up.
- `test-exports/` is gitignored scratch space for files to hand-import into other tools.

## Git

- The remote is `origin` (github.com/RobertTate/TaleRound), and `main` tracks it.
- Commit or push only when asked. Commit messages: a short summary line, then plain-language detail about what changed and why.
