import { findSb, midOf } from './model';
import { render } from './render';
import { story } from './store';

/* ================= camera ================= */
export const cv=document.getElementById('cv')!, worldG=document.getElementById('world')!, frontG=document.getElementById('front')!;
type Pt = { x:number; y:number };
type Arcish = { s:number; e:number; a:number };   // a beat, or a subplot beat's span: start, end and middle angle
export const R=300; export let W=0,H=0, cam={x:0,y:0,k:1}, kFit=1, anim=0;
export const PW=360, panelOpen=()=>document.body.classList.contains('panel');
export const VW=()=>W-(panelOpen()?PW:0);
export function measure(){ const r=cv.getBoundingClientRect(); W=r.width; H=r.height; kFit=Math.min(VW(),H)/(2*R+330); }
export const S=(x:number,y:number):Pt=>({x:VW()/2+(x-cam.x)*cam.k, y:H/2+(y-cam.y)*cam.k});
export const toW=(sx:number,sy:number):Pt=>({x:cam.x+(sx-VW()/2)/cam.k, y:cam.y+(sy-H/2)/cam.k});
export const rad=(a:number)=>a*Math.PI/180;
export const WP=(a:number,r=R):Pt=>({x:r*Math.sin(rad(a)), y:-r*Math.cos(rad(a))});
export function P(a:number,off=0){ const c=S(0,0), r=R*cam.k+off; return {x:c.x+r*Math.sin(rad(a)), y:c.y-r*Math.cos(rad(a)), a}; }
export function arc(a1:number,a2:number,off=0){ const p=P(a1,off), q=P(a2,off), r=Math.max(1,R*cam.k+off), large=(a2-a1)>180?1:0;
  return `M${p.x.toFixed(1)},${p.y.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 ${large} 1 ${q.x.toFixed(1)},${q.y.toFixed(1)}`; }
export function sector(a1:number,a2:number,r1:number,r2:number){ const c=S(0,0), pt=(a:number,r:number)=>`${(c.x+r*Math.sin(rad(a))).toFixed(1)},${(c.y-r*Math.cos(rad(a))).toFixed(1)}`, large=(a2-a1)>180?1:0;
  return r1<1? `M${c.x.toFixed(1)},${c.y.toFixed(1)} L${pt(a1,r2)} A${r2},${r2} 0 ${large} 1 ${pt(a2,r2)} Z`
             : `M${pt(a1,r2)} A${r2},${r2} 0 ${large} 1 ${pt(a2,r2)} L${pt(a2,r1)} A${r1},${r1} 0 ${large} 0 ${pt(a1,r1)} Z`; }
// scenes sit along their beat, leaving room around the beat's own node (and its cast badges) and the link chips at each end
export function sceneAngle(b:Arcish,j:number,n:number){ const px=(d:number)=>d/(rad(1)*R*cam.k), pad=Math.min(px(34),(b.e-b.s)*.12), gap=Math.min(px(42),(b.e-b.s)*.2);
  const L1=Math.max(0,(b.a-gap)-(b.s+pad)), L2=Math.max(0,(b.e-pad)-(b.a+gap)), u=(L1+L2)*(j+.5)/n;
  return u<L1? b.s+pad+u : b.a+gap+(u-L1); }
export const subOffK=(j:number,k:number)=>Math.min(R*k*(.24+.09*j),170+100*j), subOff=(j:number)=>subOffK(j,cam.k);   // how far inside the main ring subplot j sits, in pixels
export const zoom=()=>cam.k/kFit, lvl=()=> zoom()<1.7?0 : zoom()<3.4?1 : 2;
export const onScreen=(p:Pt,m=60)=>p.x>-m&&p.x<VW()+m&&p.y>-m&&p.y<H+m;
export function flyTo(x:number,y:number,k:number,ms=520){
  cancelAnimationFrame(anim); wz=null; const a={...cam}, t0=performance.now(), lk0=Math.log(a.k), lk1=Math.log(k);
  const step=(now:number)=>{ const u=Math.min(1,(now-t0)/ms), e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
    cam.x=a.x+(x-a.x)*e; cam.y=a.y+(y-a.y)*e; cam.k=Math.exp(lk0+(lk1-lk0)*e); render(); if(u<1) anim=requestAnimationFrame(step); };
  anim=requestAnimationFrame(step); }
// keep the circle in reach: the view's centre can't stray further from the circle's centre than the ring plus
// 40% of the screen, so some of the ring is always on screen however far you drag or zoom out off to one side
export function clampCam(){ const lim=R+.4*Math.min(VW(),H)/cam.k, d=Math.hypot(cam.x,cam.y); if(d>lim){ cam.x*=lim/d; cam.y*=lim/d; } }
export function fit(){ measure(); flyTo(0,0,kFit); }
export function beatK(b:Arcish){ return Math.min(14*kFit, .62*VW()/(rad(b.e-b.s)*R)); }
export function flyBeat(b:Arcish){ measure(); const w=WP(b.a); flyTo(w.x,w.y,beatK(b)); }
export function flyAct(i:number){ measure(); const w=WP(45+90*i,R*.62); flyTo(w.x,w.y,Math.min(VW(),H-30)/(R*1.25+230)); }
export function flySb(id:string){ const f=findSb(id); if(!f) return; measure(); const j=story.subs.indexOf(f.sp), k=Math.max(3.6*kFit,Math.min(14*kFit,(.5*VW()/rad(f.x.e-f.x.s)+170+100*j)/R)), off=subOffK(j,k), w=WP(midOf(f.x),R-off*.5/k); flyTo(w.x,w.y,k); }
// the camera bearing (clockwise from the top) of a screen point
export const angleAt=(x:number,y:number)=>{ const c=S(0,0); let a=Math.atan2(x-c.x,-(y-c.y))*180/Math.PI; return a<0? a+360 : a; };
// stop any fly or wheel glide in progress (a pan takes over)
export function stopGlide(){ cancelAnimationFrame(anim); wz=null; }
// wheel zoom: each notch moves a target, and the camera glides to it a frame at a time, keeping the point under the mouse still
export let wz:{k:number; mx:number; my:number; w:Pt}|null=null;   // the target zoom, the mouse, and the world point under it
export function wheelZoom(mx:number,my:number,dy:number){ cancelAnimationFrame(anim);
  const k0= wz&&Math.abs(Math.log(wz.k/cam.k))>.002? wz.k : cam.k, k=Math.min(16*kFit,Math.max(.6*kFit,k0*Math.exp(-Math.max(-160,Math.min(160,dy))*.0022)));
  wz={k,mx,my,w:toW(mx,my)};   // restart the glide on every notch (a pan or a fly may have stopped it)
  const step=()=>{ if(!wz) return; const lk=Math.log(cam.k), lt=Math.log(wz.k), d=lt-lk;
      cam.k= Math.abs(d)<.002? wz.k : Math.exp(lk+d*.28);
      cam.x=wz.w.x-(wz.mx-VW()/2)/cam.k; cam.y=wz.w.y-(wz.my-H/2)/cam.k; clampCam(); render();
      if(cam.k===wz.k) wz=null; else anim=requestAnimationFrame(step); };
  anim=requestAnimationFrame(step); }
