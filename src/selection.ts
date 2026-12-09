import { fit, flyAct, flyBeat, flySb, measure, zoom } from './camera';
import { ch, findSb, findScene, subOf } from './model';
import { renderBar, renderPanel } from './panel';
import { peekClear } from './peek';
import { render } from './render';
import { save } from './store';
import { BK } from './template';
import { renderTL, wantTLScroll } from './timeline';
import type { Sel } from './types';

/* ================= selection ================= */
export let sel:Sel|null=null;   // {t:'act',i} | {t:'beat',k} | {t:'scene',id} | {t:'cast'} | {t:'char',id}
export let hoverKey:string|null=null;
export function fixSel(){ if(!sel) return; if(sel.t==='scene'&&!findScene(sel.id!)) sel=null; if(sel?.t==='char'&&!ch(sel.id!)) sel={t:'cast'}; if(sel?.t==='sb'&&!findSb(sel.id!)) sel=null; if(sel?.t==='sub'&&!subOf(sel.id!)) sel={t:'subs'}; }
export const selBeat=()=> sel? sel.t==='beat'? BK[sel.k!] : sel.t==='scene'? (f=>f&&!f.x? f.b : null)(findScene(sel.id!)) : null : null;
export function open(s:Sel,fly=true){ sel=s; wantTLScroll(); peekClear(); renderPanel(); measure();
  if(fly){ if(s.t==='beat') flyBeat(BK[s.k!]); else if(s.t==='scene'){ const f=findScene(s.id!); if(f) f.x? flySb(f.x.id) : flyBeat(f.b); } else if(s.t==='act') flyAct(s.i!); else if(s.t==='sb') flySb(s.id!); else if((s.t==='sub'||s.t==='subs')&&zoom()>1.2) fit(); else if(s.t==='cast'&&zoom()>1.2) fit(); }
  render(); renderTL(); }
export function close(){ sel=null; renderPanel(); render(); renderBar(); renderTL(); }
export function all(){ renderPanel(); render(); renderBar(); renderTL(); }
export function changed(){ save(); all(); }
export function setSel(s:Sel|null){ sel=s; }
