/* ===== input: the Theme menu in the top bar =====
   Lists "Match my system" and every theme in THEMES as radio buttons, each with a swatch.
   Picking one switches at once and is remembered (see themes.ts). */
import { AUTO, THEMES, initTheme, setTheme, themeChoice } from './themes';
import { esc } from './helpers';

const BTN = document.getElementById('themebtn')!;
const MENU = document.getElementById('thememenu')!;

const swatch = (cols: string[]) => `<span class="sw">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span>`;
const row = (id: string, name: string, cols: string[]) =>
  `<label><input type="radio" name="theme" value="${id}"${themeChoice() === id ? ' checked' : ''}>${esc(name)}${swatch(cols)}</label>`;

function draw(): void {
  const light = THEMES.find(t => !t.dark), dark = THEMES.find(t => t.dark);
  MENU.innerHTML = '<div class="sh">Theme</div>'
    + row(AUTO, 'Match my system', [light?.swatch[0] ?? '#fff', dark?.swatch[0] ?? '#000'])
    + THEMES.map(t => row(t.id, t.name, t.swatch)).join('');
}

initTheme();
draw();
BTN.addEventListener('click', e => { e.stopPropagation(); MENU.classList.toggle('on'); BTN.classList.toggle('on', MENU.classList.contains('on')); });
MENU.addEventListener('change', e => {
  const input = e.target as HTMLInputElement;
  if (input.name === 'theme') setTheme(input.value);
});
document.addEventListener('pointerdown', e => {
  if (!(e.target as Element).closest('.themewrap')) { MENU.classList.remove('on'); BTN.classList.remove('on'); }
});
