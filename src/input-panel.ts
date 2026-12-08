import { fit } from './camera';
import { exportOne, goToStory, newStory, pickImport, removeStory } from './input-stories';
import { WEAK, toast } from './helpers';
import { beatData, ch, findSb, findScene, nextHolder, placeSb, sceneList, sortSub, subOf } from './model';
import { PNL, grow, renderBar, renderPanel, setPickerOpen } from './panel';
import { setPeek, targetOf } from './peek';
import { render } from './render';
import { all, changed, close, open, sel, setSel } from './selection';
import { nid, save, snap, story, undoStack } from './store';
import { BEATS, BK, KINDS, SUBCOL } from './template';

/* ================= input: sidebar ================= */
let typingSnap=null;   // the story as it was when you started typing, pushed to undo on the first keystroke
PNL.addEventListener('mouseover',(e:any)=>setPeek(targetOf(e.target)));
PNL.addEventListener('mouseleave',()=>setPeek(null));
PNL.addEventListener('toggle',(e:any)=>{ if(e.target.classList.contains('picker')) setPickerOpen(e.target.open); },true);
PNL.addEventListener('scroll',()=>{ const st=PNL.querySelector('.stick'); if(st) st.classList.toggle('stuck',PNL.scrollTop>2); });
PNL.addEventListener('click',(e:any)=>{
  const sb=e.target.closest('.seg button'); if(sb){ const o=sb.closest('[data-owner]').dataset.owner; snap(); nextHolder(o).next=sb.dataset.v; changed(); return; }
  if(e.target.closest('select')) return;
  const a=e.target.closest('a'); if(a) e.preventDefault();
  if(e.target.closest('[data-close]')){ close(); return; }
  const dst=e.target.closest('[data-delstory]'); if(dst){ removeStory(dst.dataset.delstory); return; }
  if(e.target.closest('[data-import]')){ pickImport(); return; }
  const sto=e.target.closest('[data-story]'); if(sto){ goToStory(sto.dataset.story); return; }
  if(e.target.closest('[data-crumb="story"]')){ setSel(null); renderPanel(); fit(); return; }
  const un=e.target.closest('[data-uncast]'); if(un){ snap(); const {d,b:hb}=castHolder(), [x]=d.cast.splice(+un.dataset.uncast,1);
    if(hb.m.includes(x.m) && !d.cast.some(y=>y.m===x.m)) (d.skip||(d.skip=[])).push(x.m);   // removed on purpose: don't suggest that mask here again
    changed(); return; }
  const as=e.target.closest('[data-addscene]'); if(as){ snap(); const s={id:nid(),title:'',notes:''}; nextHolder(as.dataset.addscene).scenes.push(s); save(); open({t:'scene',id:s.id}); setTimeout(()=>{ const i=document.getElementById('pt'); if(i) i.focus(); },40); return; }
  const ds=e.target.closest('[data-delscene]'); if(ds){ const f=findScene(ds.dataset.delscene); snap(); sceneList(f).splice(f.j,1); save(); open(f.x? {t:'sb',id:f.x.id} : {t:'beat',k:f.b.k},false); toast('Scene deleted'); return; }
  const ac=e.target.closest('[data-addchar]'); if(ac){ newChar(story.chars.length?'ally':'hero',null,ac.dataset.addchar); return; }
  const sk=e.target.closest('[data-skip]'); if(sk){ snap(); const d=castHolder().d; (d.skip||(d.skip=[])).push(sk.dataset.skip); changed(); return; }
  const asb=e.target.closest('[data-addsub]'); if(asb){ snap(); const n=story.subs.length, s={id:nid(),name:`Subplot ${n+1}`,lead:'',col:SUBCOL[n%SUBCOL.length],notes:'',beats:[]}; story.subs.push(s); save(); open({t:'sub',id:s.id},false); setTimeout(()=>{ const i=document.getElementById('sn') as HTMLInputElement; if(i){ i.focus(); i.select(); } },40); return; }
  const dsp=e.target.closest('[data-delsub]'); if(dsp){ snap(); story.subs=story.subs.filter(s=>s.id!==dsp.dataset.delsub); save(); open({t:'subs'},false); toast('Subplot deleted'); return; }
  const dsb=e.target.closest('[data-delsb]'); if(dsb){ const f=findSb(dsb.dataset.delsb); snap(); f.sp.beats.splice(f.j,1); save(); open({t:'sub',id:f.sp.id},false); toast('Beat removed from subplot'); return; }
  if(e.target.closest('label.tpl')) return;
  const dc=e.target.closest('[data-delchar]'); if(dc){ const id=dc.dataset.delchar; snap(); story.chars=story.chars.filter(c=>c.id!==id); BEATS.forEach(b=>{ const d=beatData(b.k); d.cast=d.cast.filter(x=>x.c!==id); }); story.subs.forEach(sp=>sp.beats.forEach(x=>{ x.cast=(x.cast||[]).filter(y=>y.c!==id); })); story.subs.forEach(s=>{ if(s.lead===id) s.lead=''; }); save(); open({t:'cast'},false); toast('Character deleted'); return; }
  const t=targetOf(e.target); if(!t||t.t==='arch') return;
  if(e.target.closest('[data-peek]')&&!e.target.closest('a')) return;
  if(e.target.closest('.castrow')&&!e.target.closest('.nm')&&sel.t!=='cast') return;
  open(t);
});
// the open beat whose cast is being edited: a main beat or a subplot beat (d holds the cast, b its template beat)
export function castHolder(){ if(sel.t==='sb'){ const x=findSb(sel.id).x; return {d:x,b:BK[x.k]}; } return {d:beatData(sel.k),b:BK[sel.k]}; }
export function newChar(arch,thenCastIn,kind='person'){
  const name=prompt(kind==='person'?'Character name':`Name this ${KINDS[kind].n.toLowerCase()}`); if(!name||!name.trim()) return null;
  snap(); const C={id:nid(),name:name.trim(),arch:arch||'ally',kind,notes:''}; story.chars.push(C);
  if(thenCastIn) thenCastIn.d.cast.push({c:C.id,m:thenCastIn.m||C.arch});
  save(); if(thenCastIn) all(); else open({t:'char',id:C.id},false); return C; }
PNL.addEventListener('change',(e:any)=>{
  if(e.target.dataset.newstory!==undefined){ const v=e.target.value; e.target.value=''; if(v) newStory(v); return; }
  if(e.target.dataset.exportas!==undefined){ const v=e.target.value; e.target.value=''; if(v) exportOne(e.target.dataset.exportas,v); return; }
  const t=e.target;
  if(t.dataset.castfor!==undefined){ const v=t.value, m=t.dataset.castfor; if(!v) return;
    if(v.startsWith('__new')){ t.value=''; newChar(m||'ally',{d:castHolder().d,m},v.split(':')[1]); return; }
    snap(); castHolder().d.cast.push({c:v,m:m||ch(v).arch}); changed(); return; }
  if(t.dataset.mask!==undefined){ snap(); castHolder().d.cast[+t.dataset.mask].m=t.value; changed(); return; }
  if(t.dataset.sublead!==undefined){ snap(); subOf(sel.id).lead=t.value; changed(); return; }
  if(t.dataset.tplk!==undefined){ const sp=subOf(sel.id), k=t.dataset.tplk; snap();
    if(t.checked){ const [s_,e_]=placeSb(sp,k); sp.beats.push({id:nid(),k,s:s_,e:e_,text:'',notes:'',next:'',scenes:[],cast:[]}); sortSub(sp); }
    else { const x=sp.beats.find(x=>x.k===k); sp.beats=sp.beats.filter(y=>y!==x); if(x.text||x.notes||x.scenes.length) toast(`Removed ${BK[k].n} from ${sp.name}`); }
    changed(); return; }
  if(t.dataset.addcharsel!==undefined){ const k=t.value; t.value=''; if(k) newChar(story.chars.length?'ally':'hero',null,k); return; }
  if(t.dataset.charkind!==undefined){ snap(); ch(sel.id).kind=t.value; changed(); return; }
  if(t.dataset.chararch!==undefined){ snap(); ch(sel.id).arch=t.value; changed(); return; }
});
PNL.addEventListener('focusin',(e:any)=>{ if(/INPUT|TEXTAREA/.test(e.target.tagName)) typingSnap=JSON.stringify(story); });
PNL.addEventListener('keydown',(e:any)=>{ if(e.key==='Enter'&&(e.target.classList.contains('grow')||e.target.id==='cn'||e.target.id==='sn')){ e.preventDefault(); e.target.blur(); } });
PNL.addEventListener('input',(e:any)=>{
  const t=e.target; if(typingSnap){ undoStack.push(typingSnap); typingSnap=null; }
  if(t.classList.contains('grow')){ if(/\n/.test(t.value)) t.value=t.value.replace(/\s*\n\s*/g,' '); grow(t); }
  if(t.dataset.acthead!==undefined){ story.acts[+t.dataset.acthead].head=t.value; save(); render(); return; }
  if(t.dataset.actnote!==undefined){ story.acts[+t.dataset.actnote].notes=t.value; save(); return; }
  if(t.id==='pt'){
    if(sel.t==='beat'){ beatData(sel.k).text=t.value; document.getElementById('pw').classList.toggle('on',WEAK.test(t.value)); const fc=document.getElementById('flowcur'); if(fc) fc.textContent=t.value; }
    else if(sel.t==='sb'){ findSb(sel.id).x.text=t.value; document.getElementById('pw').classList.toggle('on',WEAK.test(t.value)); const fc=document.getElementById('flowcur'); if(fc) fc.textContent=t.value; }
    else { const f=findScene(sel.id); f.s.title=t.value; const fc=document.getElementById('flowcur'); if(fc) fc.textContent=t.value||'untitled scene'; }
    save(); render(); return; }
  if(t.id==='pn'){ if(sel.t==='beat') beatData(sel.k).notes=t.value; else if(sel.t==='sb') findSb(sel.id).x.notes=t.value; else findScene(sel.id).s.notes=t.value; save(); return; }
  if(t.id==='cn'){ ch(sel.id).name=t.value; save(); render(); renderBar(); return; }
  if(t.id==='sn'){ subOf(sel.id).name=t.value; save(); render(); return; }
  if(t.id==='snotes'){ subOf(sel.id).notes=t.value; save(); return; }
  if(t.id==='cnotes'){ ch(sel.id).notes=t.value; save(); return; }
});
