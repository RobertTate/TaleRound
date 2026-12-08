import { cv } from './camera';
import { appearances, beatData, concurrent, during, findSb, findScene, sbAppearances, subOf } from './model';
import { peek } from './peek';
import { sel } from './selection';
import { BEATS, BK } from './template';
import type { Sel, SubBeat, Subplot, TplBeat } from './types';

/* ================= what shows: hover, focus and the Show menu ================= */
export let autoT:string[]=[], autoO:string[]=[], mapHov:string|null=null, hovT=0;
export const show={name:false,text:false,cast:false,links:false,sub:false,scn:false};
export const visStyle=document.createElement('style'); document.head.appendChild(visStyle);
export const peekKeys=(p:Sel|null)=> !p? [] : p.t==='beat'? ['b-'+p.k] : p.t==='sb'? ['s-'+p.id] : p.t==='scene'? ['c-'+p.id] : [];
// what an open item lights up (lit), and whose details it shows (det)
export function focusOf():{lit:string[]; det:string[]; cast?:string[]}|null{
  if(!sel) return null; const s=sel, scn=(xs:{id:string}[])=>xs.map(y=>'c-'+y.id);
  const beatLit=(b:TplBeat)=>{ const o=['b-'+b.k, ...scn(beatData(b.k).scenes)]; if(b.i>0) o.push('b-'+BEATS[b.i-1].k); if(b.i<15) o.push('b-'+BEATS[b.i+1].k); for(const {x} of concurrent(b)) o.push('s-'+x.id); return o; };
  const sbLit=(sp:Subplot,x:SubBeat)=>{ const i=sp.beats.indexOf(x), o=['s-'+x.id,'u-'+sp.id, ...scn(x.scenes), ...during(x).map(b=>'b-'+b.k)]; if(i>0) o.push('s-'+sp.beats[i-1].id); if(i<sp.beats.length-1) o.push('s-'+sp.beats[i+1].id); return o; };
  if(s.t==='beat'){ const b=BK[s.k!]; return {lit:beatLit(b), det:['b-'+b.k]}; }
  if(s.t==='scene'){ const f=findScene(s.id!); if(!f) return null; return f.x? {lit:sbLit(f.sp!,f.x), det:['s-'+f.x.id,'c-'+s.id]} : {lit:beatLit(f.b), det:['b-'+f.b.k,'c-'+s.id]}; }
  if(s.t==='act'){ const bs=BEATS.filter(b=>b.act===s.i); return {lit:['a-'+s.i, ...bs.flatMap(b=>['b-'+b.k, ...scn(beatData(b.k).scenes)])], det:bs.map(b=>'b-'+b.k)}; }
  if(s.t==='sb'){ const f=findSb(s.id!); return f? {lit:sbLit(f.sp,f.x), det:['s-'+s.id]} : null; }
  if(s.t==='sub'){ const sp=subOf(s.id!); return sp? {lit:['u-'+sp.id, ...sp.beats.flatMap(x=>['s-'+x.id, ...scn(x.scenes)])], det:sp.beats.map(x=>'s-'+x.id)} : null; }
  if(s.t==='char'){ const ks=[...appearances(s.id!).map(a=>'b-'+a.b.k), ...sbAppearances(s.id!).map(a=>'s-'+a.x.id)]; return {lit:['h',...ks], det:[], cast:ks}; }
  return null; }
// rewrite one small style sheet instead of the map, so details fade in and out
export function updateVis(){
  const f=focusOf(), hov= mapHov? mapHov.split(' ') : peekKeys(peek), det=new Set([...(f?f.det:[]), ...hov, ...autoO]);
  const q=(k:string)=>`[data-o~="${k}"]`, cats=(Object.keys(show) as (keyof typeof show)[]).filter(c=>show[c]); let css='';
  for(const c of cats) css+=`#cv .dt.k-${c}{opacity:1;pointer-events:auto}`;
  if(show.cast) css+=`#cv#cv#cv .dtinv{opacity:0}`;
  for(const k of autoT) css+=`#cv#cv ${q(k)}.dt.k-text{opacity:1}`;   // up close: the subplot beats at the centre show their text too
  for(const k of det) css+=`#cv#cv ${q(k)}.dt{opacity:1;pointer-events:auto}#cv#cv#cv ${q(k)}.dtinv{opacity:0}`;
  if(f){ for(const c of cats) css+=`#cv.focusing .dt.k-${c}{opacity:.3}`;
    for(const k of (f.cast||[])) css+=`#cv#cv ${q(k)}.dt.k-cast{opacity:1;pointer-events:auto}#cv#cv#cv ${q(k)}.dtinv{opacity:0}`;
    for(const k of new Set([...f.lit,...hov])){ css+=`#cv#cv.focusing ${q(k)}:not(.dt){opacity:1}`; for(const c of cats) css+=`#cv#cv.focusing ${q(k)}.dt.k-${c}{opacity:1}`; } }
  cv.classList.toggle('focusing',!!f);
  cv.classList.toggle('sbhov', hov.some(k=>k.startsWith('s-')));   // a subplot beat's text reaches in over the act labels: let them step back
  cv.classList.toggle('actpeek', !!(peek&&peek.t==='act') || !!(sel&&sel.t==='act'));
  if(visStyle.textContent!==css) visStyle.textContent=css; }
export function setHov(o:string|null){ clearTimeout(hovT); if(o===mapHov) return;
  if(o){ mapHov=o; updateVis(); } else hovT=setTimeout(()=>{ mapHov=null; updateVis(); },160); }
export function setAuto(o:string[],t:string[]){ autoO=o; autoT=t; }
