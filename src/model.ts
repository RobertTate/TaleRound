import { story } from './store';
import { BEATS, BK } from './template';

export const ch=id=>story.chars.find(c=>c.id===id);
export const beatData=k=>story.beats[k];
export function findScene(id){ for(const b of BEATS){ const sc=story.beats[b.k].scenes, j=sc.findIndex(s=>s.id===id); if(j>=0) return {b,s:sc[j],j}; }
  for(const sp of story.subs) for(const x of sp.beats){ const j=x.scenes.findIndex(s=>s.id===id); if(j>=0) return {b:BK[x.k],s:x.scenes[j],j,sp,x}; } return null; }
export const sceneList=f=> f.x? f.x.scenes : beatData(f.b.k).scenes;
export const allScenes=()=>BEATS.flatMap(b=>story.beats[b.k].scenes.map((s,j)=>({b,s,j})));
// subplots: each beat is one of the 16 template beats (its role), spanning its own stretch of time against the main plot
export const subOf=id=>story.subs.find(s=>s.id===id);
export function findSb(id){ for(const sp of story.subs){ const j=sp.beats.findIndex(x=>x.id===id); if(j>=0) return {sp,x:sp.beats[j],j}; } return null; }
export const sortSub=sp=>sp.beats.sort((a,b)=>BK[a.k].i-BK[b.k].i);
export const midOf=x=>(x.s+x.e)/2;
export const spanOf=x=>({s:x.s,e:x.e,a:midOf(x)});   // shaped like a main beat, for sceneAngle
export const during=x=>BEATS.filter(b=>b.s<x.e-.01&&b.e>x.s+.01);   // the main beats it overlaps
export const duringText=x=>{ const d=during(x); return d.length? d.length===1? d[0].n : `${d[0].n} → ${d[d.length-1].n}` : ''; };
export const echoOf=x=>{ const d=during(x); return d.some(m=>m.k===x.k)? 'same' : d.some(m=>BK[x.k].mir===m.k)? 'mirror' : null; };
export const concurrent=b=>story.subs.flatMap(sp=>sp.beats.filter(x=>during(x).includes(b)).map(x=>({sp,x})));
export const nextHolder=o=> o.startsWith('sb:')? findSb(o.slice(3)).x : beatData(o);
export const subLimits=(sp,x)=>{ const j=sp.beats.indexOf(x); return [j>0? sp.beats[j-1].e : 0, j<sp.beats.length-1? sp.beats[j+1].s : 360]; };
export const MINW=3;   // the shortest a subplot beat can be, in degrees
export const touches=(x,y)=>!!(x&&y&&y.s-x.e<.25);   // two subplot beats back to back
// a new beat starts on its main-plot twin, trimmed to fit between its neighbours
export function placeSb(sp,k){ const i=BK[k].i, prev=[...sp.beats].reverse().find(x=>BK[x.k].i<i), next=sp.beats.find(x=>BK[x.k].i>i);
  const lo=prev?prev.e:0, hi=next?next.s:360; let s=Math.max(lo,BK[k].s+1), e=Math.min(hi,BK[k].e-1);
  if(e-s<MINW){ const w=Math.min(16,hi-lo), m=(lo+hi)/2; s=m-w/2; e=m+w/2; } return [s,e]; }
export const appearances=cid=>BEATS.filter(b=>story.beats[b.k].cast.some(x=>x.c===cid)).map(b=>({b,m:story.beats[b.k].cast.find(x=>x.c===cid).m}));
export const sbAppearances=cid=>story.subs.flatMap(sp=>sp.beats.filter(x=>(x.cast||[]).some(y=>y.c===cid)).map(x=>({sp,x,m:x.cast.find(y=>y.c===cid).m})));
export const initials=n=>n.replace(/^(the|captain)\s+/i,'').split(/[\s,]+/).filter(Boolean).slice(0,1).map(w=>w[0].toUpperCase()).join('')||'?';
