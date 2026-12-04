import { H, P, R, S, VW, arc, cam, lvl, sceneAngle, sector, subOff } from './camera';
import { esc, trunc } from './helpers';
import { appearances, beatData, ch, concurrent, during, findSb, findScene, midOf, sbAppearances, sceneList, spanOf, subOf } from './model';
import { bandW, subW, subsVisible } from './render';
import { sel } from './selection';
import { story } from './store';
import { ACTS, ARCH, BEATS, BK } from './template';
import type { Sel } from './types';
import { updateVis } from './vis';

/* ================= peek: hover something, see it on the map ================= */
export let peek:Sel=null; export const layers=new Map();
export const pkKey=p=> p? p.t+':'+(p.k??p.i??p.id??p.a) : null;
export function isOpen(p){ if(!p||!sel) return false;
  return (p.t==='beat'&&sel.t==='beat'&&sel.k===p.k)||(p.t==='scene'&&sel.t==='scene'&&sel.id===p.id)||(p.t==='act'&&sel.t==='act'&&sel.i===p.i)||(p.t==='char'&&sel.t==='char'&&sel.id===p.id)||(p.t==='cast'&&sel.t==='cast')||(p.t==='sb'&&sel.t==='sb'&&sel.id===p.id)||(p.t==='sub'&&sel.t==='sub'&&sel.id===p.id); }
export function peekSvg(p){
  if(!p) return ''; const L=lvl(), bw=bandW(); let o='', at=null, col='#6741d9', label='';
  const ringAt=(b,c,r=L===0?15:18)=>{ const q=P(b.a); return `<circle class="peek-ring" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r}" stroke="${c}"/>`; };
  if(p.t==='beat'){ const b=BK[p.k]; col=ACTS[b.act].col;
    o+=`<path class="peek-band" d="${arc(b.s,b.e)}" stroke="${col}" stroke-width="${bw+12}"/>`;
    for(const s of [-1,1]) o+=`<path class="peek-edge" d="${arc(b.s,b.e,s*(bw/2+6))}" stroke="${col}"/>`;
    if(subsVisible())
    for(const {sp,x} of concurrent(b)) o+=`<path class="peek-band" d="${arc(Math.max(x.s,b.s),Math.min(x.e,b.e),-subOff(story.subs.indexOf(sp)))}" stroke="${sp.col}" stroke-width="${subW()+12}"/>`;
    at=P(b.a); label=b.n; }
  else if(p.t==='scene'){ const f=findScene(p.id); if(!f) return ''; const sc=sceneList(f), off= f.x? -subOff(story.subs.indexOf(f.sp)) : 0; col= f.x? f.sp.col : ACTS[f.b.act].col;
    const a=sceneAngle(f.x? spanOf(f.x) : f.b,f.j,sc.length), q=P(a,off);
    o+=`<circle class="peek-ring" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${L===2?12:8}" stroke="${col}"/>`; if(L<2) o+=`<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4" fill="${col}"/>`;
    at=q; label=f.s.title||'untitled scene'; }
  else if(p.t==='sb'){ const f=findSb(p.id); if(!f) return ''; const off=-subOff(story.subs.indexOf(f.sp)), X=f.x; col=f.sp.col;
    o+=`<path class="peek-sector" d="${sector(X.s,X.e,R*cam.k+off,R*cam.k)}" fill="${col}" stroke="none"/>`;
    for(const mb of during(X)) o+=`<path class="peek-band" d="${arc(Math.max(mb.s,X.s),Math.min(mb.e,X.e))}" stroke="${ACTS[mb.act].col}" stroke-width="${bw+12}"/>`;
    o+=`<path class="peek-band" d="${arc(X.s,X.e,off)}" stroke="${col}" stroke-width="${subW()+12}"/>`;
    for(const s of [-1,1]) o+=`<path class="peek-edge" d="${arc(X.s,X.e,off+s*(subW()/2+6))}" stroke="${col}"/>`;
    at=P(midOf(X),off); label=`${f.sp.name}: ${BK[X.k].n}`; }
  else if(p.t==='sub'){ const sp=subOf(p.id); if(!sp) return ''; col=sp.col; const off=-subOff(story.subs.indexOf(sp)), c=S(0,0);
    o+=`<circle class="peek-band" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${(R*cam.k+off).toFixed(1)}" stroke="${col}" stroke-width="14"/>`;
    for(const x of sp.beats) o+=`<path class="peek-band" d="${arc(x.s,x.e,off)}" stroke="${col}" stroke-width="${subW()+12}"/>`; }
  else if(p.t==='act'){ col=ACTS[p.i].col; const rR=R*cam.k; o+=`<path class="peek-sector" d="${sector(90*p.i,90*p.i+90,0,rR+(L?120:40))}" fill="${col}" stroke="${col}"/>`; at=P(45+90*p.i,-rR*.6); label=`${ACTS[p.i].n}: ${ACTS[p.i].name}`; }
  else if(p.t==='char'){ const C=ch(p.id); if(!C) return ''; col=ARCH[C.arch].col;
    for(const {b,m} of appearances(p.id)) o+=ringAt(b,ARCH[m].col);
    if(subsVisible()) for(const {sp,x,m} of sbAppearances(p.id)){ const q=P(midOf(x),-subOff(story.subs.indexOf(sp))); o+=`<circle class="peek-ring" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${lvl()?14:10}" stroke="${ARCH[m].col}"/>`; } }
  else if(p.t==='arch'){ col=ARCH[p.a].col; for(const b of BEATS) if(beatData(b.k).cast.some(x=>x.m===p.a)) o+=ringAt(b,col); }
  else if(p.t==='cast'){ const c=S(0,0); o+=`<circle class="peek-ring" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="44" stroke="#6741d9"/>`; }
  // off screen? point to it from the edge of the map
  const x1=30,x2=VW()-30,y1=30,y2=H-30;
  if(at && (at.x<x1||at.x>x2||at.y<y1||at.y>y2)){
    const cx=(x1+x2)/2, cy=(y1+y2)/2, dx=at.x-cx, dy=at.y-cy, s=Math.min(dx?(dx>0?x2-cx:x1-cx)/dx:1e9, dy?(dy>0?y2-cy:y1-cy)/dy:1e9);
    const ex=cx+dx*s, ey=cy+dy*s, an=Math.atan2(dy,dx), t=trunc(label,34), w=t.length*6.6+16;
    const tx=Math.max(x1+w/2,Math.min(x2-w/2,ex-Math.cos(an)*(w/2+18))), ty=Math.max(y1+12,Math.min(y2-12,ey-Math.sin(an)*22));
    o+=`<g class="peek-arrow"><path d="M-9,-8 L5,0 L-9,8 Z" fill="${col}" transform="translate(${ex.toFixed(1)},${ey.toFixed(1)}) rotate(${(an*180/Math.PI).toFixed(1)})"/><rect x="${(tx-w/2).toFixed(1)}" y="${(ty-11).toFixed(1)}" width="${w.toFixed(1)}" height="22" rx="11" fill="${col}"/><text x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle">${esc(t)}</text></g>`; }
  return o;
}
export function renderPeek(){ if(peek&&isOpen(peek)) setPeek(null); for(const L of layers.values()) L.g.innerHTML=peekSvg(L.p); }
export function setPeek(p){ setPeek0(p); updateVis(); }
export function setPeek0(p){
  if(isOpen(p)) p=null;
  const k=pkKey(p); if(k===pkKey(peek)) return; peek=p;
  for(const [key,L] of layers) if(key!==k&&!L.t){ L.g.style.opacity='0'; L.t=setTimeout(()=>{ L.g.remove(); layers.delete(key); },260); }
  if(!p) return;
  let L=layers.get(k);
  if(L){ clearTimeout(L.t); L.t=0; }
  else { const g=document.createElementNS('http://www.w3.org/2000/svg','g'); g.style.opacity='0'; document.getElementById('peekl').appendChild(g);
    L={p,g,t:0}; layers.set(k,L); g.innerHTML=peekSvg(p); g.getBoundingClientRect(); }
  L.g.style.opacity=1;
}
export function peekClear(){ peek=null; for(const L of layers.values()){ clearTimeout(L.t); L.g.remove(); } layers.clear(); }
// what does an element point at?
export function targetOf(el){
  const n=el&&el.closest&&el.closest('[data-sb],[data-sub],[data-subs],[data-beat],[data-scene],[data-act],[data-char],[data-arch],[data-cast],[data-peek]'); if(!n) return null;
  const d=n.dataset;
  if(d.peek) return JSON.parse(d.peek);
  if(d.sb) return {t:'sb',id:d.sb}; if(d.sub) return {t:'sub',id:d.sub}; if(d.subs) return {t:'subs'};
  if(d.scene) return {t:'scene',id:d.scene}; if(d.beat) return {t:'beat',k:d.beat}; if(d.char) return {t:'char',id:d.char};
  if(d.arch) return {t:'arch',a:d.arch}; if(d.act!=null) return {t:'act',i:+d.act}; if(d.cast) return {t:'cast'}; return null; }
