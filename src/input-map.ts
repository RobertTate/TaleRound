import { angleAt, cam, clampCam, cv, kFit, measure, stopGlide, wheelZoom, zoom } from './camera';
import { MINW, findSb, subLimits } from './model';
import { renderPanel } from './panel';
import { setPeek } from './peek';
import { render } from './render';
import { close, open, sel } from './selection';
import { save, snap } from './store';
import { setHov } from './vis';
import { mapTarget } from './zones';

/* ================= input: map ================= */
export let drag=null;
export const local=e=>{ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
export const hintGone=()=>document.getElementById('hint').classList.add('gone');   // once you've zoomed or panned, the hint has done its job
cv.addEventListener('pointerdown',(e:any)=>{ const [x,y]=local(e), sbEl=e.target.closest&&e.target.closest('[data-sb]'); drag={x0:x,y0:y,cam:{...cam},moved:false,el:e.target,tgt:mapTarget(e.target,x,y).t};
  const jEl=e.target.closest&&e.target.closest('[data-sbjoin]');
  if(jEl){ const [a,b]=jEl.dataset.sbjoin.split('|'), fa=findSb(a); if(fa) Object.assign(drag,{sb:a,join:b,j0:fa.x.e,alast:angleAt(x,y),acc:0}); }
  else   if(sbEl){ const f=findSb(sbEl.dataset.sb); if(f) Object.assign(drag,{sb:f.x.id,end:sbEl.dataset.sbend||null,s0:f.x.s,e0:f.x.e,alast:angleAt(x,y),acc:0}); }
  try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
cv.addEventListener('pointermove',(e:any)=>{ const [x,y]=local(e);
  if(!drag){ const m=mapTarget(e.target,x,y); setPeek(m.t); setHov(m.o); return; }
  if(!drag.moved && Math.hypot(x-drag.x0,y-drag.y0)>4){ drag.moved=true; hintGone(); cv.classList.add(drag.sb?'dragsb':'panning'); setPeek(null); if(drag.sb) snap(); }
  if(drag.moved && drag.sb){ // slide a subplot beat along its ring, or stretch one end; never past its neighbours
    const f=findSb(drag.sb); if(!f) return; const a=angleAt(x,y); let d=a-drag.alast; if(d>180) d-=360; if(d<-180) d+=360; drag.alast=a; drag.acc+=d;
    if(drag.join){ const Y=findSb(drag.join).x, cl=(v,a1,a2)=>Math.max(a1,Math.min(a2,v)); f.x.e=Y.s=cl(drag.j0+drag.acc,f.x.s+MINW,Y.e-MINW); render(); return; }
    const [lo,hi]=subLimits(f.sp,f.x), X=f.x, cl=(v,a1,a2)=>Math.max(a1,Math.min(a2,v));
    if(drag.end==='s') X.s=cl(drag.s0+drag.acc,lo,X.e-MINW);
    else if(drag.end==='e') X.e=cl(drag.e0+drag.acc,X.s+MINW,hi);
    else { const w=drag.e0-drag.s0; X.s=cl(drag.s0+drag.acc,lo,hi-w); X.e=X.s+w; }
    render(); setPeek({t:'sb',id:X.id}); return; }
  if(drag.moved){ stopGlide(); cam.x=drag.cam.x-(x-drag.x0)/cam.k; cam.y=drag.cam.y-(y-drag.y0)/cam.k; clampCam(); render(); } });
cv.addEventListener('pointerup',(e:any)=>{ const d=drag; drag=null; cv.classList.remove('panning','dragsb'); if(!d) return;
  if(d.moved){ if(d.sb){ save(); renderPanel(); render(); } return; }
  if(d.join) return;   // a click on a joint handle does nothing
  const t=d.tgt; if(!t){ if(sel) close(); return; }   // a click on empty map closes the panel
  if(t.t==='arch') return;
  open(t); });
cv.addEventListener('mouseleave',()=>{ setHov(null); setPeek(null); });
cv.addEventListener('wheel',(e:any)=>{ e.preventDefault(); hintGone(); const [mx,my]=local(e);
  wheelZoom(mx,my,e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?400:1)); },{passive:false});
window.addEventListener('resize',()=>{ const z=zoom(); measure(); cam.k=z*kFit; render(); });
