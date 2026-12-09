/* ===== themes: the list of themes, which one you picked, and switching between them =====
   The colours themselves live in themes.css, one block per theme. Your pick is kept in
   localStorage; "auto" (the default) follows the system's light or dark setting.
   index.html runs a few lines of its own before the page draws, so it opens in the right
   theme without a flash; keep STORE_KEY and the "auto" rule in step with that script.
   The picker menu in the top bar is wired up in input-theme.ts. */

export interface Theme {
  id: string;
  name: string;
  /** whether it is a dark theme; "auto" picks between the first light and the first dark one */
  dark: boolean;
  /** background, surface and accent, for the little swatch in the menu */
  swatch: [string, string, string];
}

export const THEMES: Theme[] = [
  { id: 'light', name: 'Light', dark: false, swatch: ['#f6f5f1', '#ffffff', '#6741d9'] },
  { id: 'dark', name: 'Dark', dark: true, swatch: ['#141416', '#1e1e22', '#7c5ce6'] },
  { id: 'starry', name: 'Starry night', dark: true, swatch: ['#0a0f24', '#1c2550', '#f2cc6b'] },
  { id: 'parchment', name: 'Medieval parchment', dark: false, swatch: ['#ecdfc0', '#f6ecd4', '#8e2a1c'] },
  { id: 'ocean', name: 'Ocean depths', dark: true, swatch: ['#05202d', '#0c3b4d', '#3ddbc8'] },
  { id: 'campfire', name: 'Campfire', dark: true, swatch: ['#170d08', '#33200f', '#ff8c3a'] },
  { id: 'forest', name: 'Enchanted forest', dark: true, swatch: ['#0b1a12', '#183526', '#a8e27a'] },
  { id: 'neon', name: 'Cyberpunk neon', dark: true, swatch: ['#0a0614', '#21123d', '#ff2bd6'] },
];

export const AUTO = 'auto';
export const STORE_KEY = 'taleround.theme';

/** a saved choice, checked: an unknown or missing theme becomes "auto" */
export function parseChoice(saved: string | null | undefined): string {
  return saved && THEMES.some(t => t.id === saved) ? saved : AUTO;
}

/** the theme to show for a choice, given whether the system prefers dark */
export function resolveTheme(choice: string, systemDark: boolean): Theme {
  const picked = THEMES.find(t => t.id === choice);
  if (picked) return picked;
  return THEMES.find(t => t.dark === systemDark) ?? THEMES[0];
}

const darkQuery = (): MediaQueryList | null =>
  typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

function readChoice(): string {
  try { return parseChoice(localStorage.getItem(STORE_KEY)); } catch { return AUTO; }
}

let current = AUTO;

/** what you picked: a theme id, or "auto" */
export const themeChoice = (): string => current;

/** put a theme on the page (no saving) */
function apply(): void {
  const t = resolveTheme(current, darkQuery()?.matches ?? false);
  document.documentElement.dataset.theme = t.id;
}

/** pick a theme (or "auto") and remember it */
export function setTheme(choice: string): void {
  current = parseChoice(choice);
  try {
    if (current === AUTO) localStorage.removeItem(STORE_KEY);
    else localStorage.setItem(STORE_KEY, current);
  } catch { /* private browsing and the like: the theme still changes, it just isn't remembered */ }
  apply();
}

/** read the saved choice, show it, and follow the system setting while on "auto" */
export function initTheme(): void {
  current = readChoice();
  apply();
  darkQuery()?.addEventListener('change', () => { if (current === AUTO) apply(); });
}
