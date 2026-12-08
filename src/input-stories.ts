import { fit } from './camera';
import { toast } from './helpers';
import { createStory, currentId, deleteStory, exportStory, importFile, openStory, stories, type ExportAs } from './library';
import { sample } from './sample';
import { all, open, sel, setSel } from './selection';
import { blank } from './store';

/* ================= input: your stories (the Stories panel, importing, dropping a file on the page) ================= */
const fail = (e: any) => { console.error(e); toast(e?.message || String(e), false); };

// show a story on the map, from the top
function showIt() { setSel(null); all(); fit(); }

export function goToStory(id: string) {
  if (id === currentId) { showIt(); return; }
  openStory(id).then(showIt, fail);
}
export function newStory(kind: string) {
  createStory(kind === 'sample' ? sample() : blank()).then(showIt, fail);
}
export function removeStory(id: string) {
  const m = stories.find(x => x.id === id); if (!m) return;
  if (!confirm(`Delete “${m.title || 'Untitled'}”? This can't be undone. Export it first if you might want it back.`)) return;
  const wasOpen = id === currentId;
  deleteStory(id).then(() => { if (sel && sel.t === 'stories') all(); if (wasOpen) fit(); toast('Story deleted', false); }, fail);
}
export function exportOne(id: string, as: ExportAs = 'taleround') { exportStory(id, as).catch(fail); }
export function pickImport() { (document.getElementById('importfile') as HTMLInputElement).click(); }

function importIt(file: File) {
  importFile(file).then(s => { showIt(); toast(`Imported “${s.title}”`, false); }, fail);
}
const IMPORT = document.getElementById('importfile') as HTMLInputElement;
IMPORT.addEventListener('change', () => { const f = IMPORT.files?.[0]; IMPORT.value = ''; if (f) importIt(f); });
// drop a .taleround file anywhere on the page
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', e => { const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); importIt(f); });

document.getElementById('storiesbtn')!.addEventListener('click', () => open({ t: 'stories' }));
