import { R, S, angleAt, cam, lvl, subOff } from './camera';
import { targetOf } from './peek';
import { bandW, subW, subsVisible } from './render';
import { story } from './store';
import { BEATS } from './template';
import type { Sel, Subplot } from './types';

/* ================= what the mouse is pointing at: by where it is, not just what it's over =================
   Each visible thread owns the space just outside it (out to the next thread): the main thread its beats,
   a subplot thread its beat at that angle, or the subplot itself where it has no beat. Inside the innermost
   thread is the act. Small things drawn on top (nodes, badges, scenes, handles, labels, the hub) still win. */
export function zoneAt(x:number,y:number):Sel|null{ const c=S(0,0), d=Math.hypot(x-c.x,y-c.y), rR=R*cam.k, out=rR+(lvl()?120:40); if(d>out) return null;
  const a=angleAt(x,y), th:{r:number; w:number; sp?:Subplot}[]=[{r:rR,w:bandW()}];
  if(subsVisible()) story.subs.forEach((sp,j)=>{ const rr=rR-subOff(j); if(rr>=50) th.push({r:rr,w:subW(),sp}); });
  th.sort((p,q)=>q.r-p.r);
  for(const t of th) if(d>=t.r-t.w/2-4){
    if(!t.sp){ const b=BEATS.find(b=>a>=b.s&&a<b.e)||BEATS[15]; return {t:'beat',k:b.k}; }
    const x=t.sp.beats.find(x=>a>=x.s&&a<=x.e); return x? {t:'sb',id:x.id} : {t:'sub',id:t.sp.id}; }
  return {t:'act',i:Math.min(3,Math.floor(a/90))}; }
export const zoneKey=(t:Sel|null)=> !t? null : t.t==='beat'? 'b-'+t.k : t.t==='sb'? 's-'+t.id : t.t==='sub'? 'u-'+t.id : t.t==='act'? 'a-'+t.i : null;
// the target under the mouse: something on top if it's there, otherwise the zone
export function mapTarget(el:Element|null,x:number,y:number){ const onTop= el&&el.closest&&el.closest('#front')? targetOf(el) : null; return onTop? {t:onTop, o:el!.closest<HTMLElement>('[data-o]')?.dataset.o||null} : (z=>({t:z, o:zoneKey(z)}))(zoneAt(x,y)); }
