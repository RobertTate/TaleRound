import { cam, kFit, measure, zoom } from './camera';
import { esc } from './helpers';
import { beatData, ch, duringText, findSb, initials } from './model';
import { setPeek, targetOf } from './peek';
import { render } from './render';
import { open, sel } from './selection';
import { story } from './store';
import { ACTS, BEATS, BK } from './template';

/* ================= timeline: the whole story top to bottom, every thread in its own lane =================
   The main plot is an outline (acts, beats, scenes). Each subplot is a thin lane on the right whose beats
   line up in time with the main beats they run alongside. Hover lights it up on the map; click flies there and opens it. */
export const TL=document.getElementById('tl'), TLW=320, tlOpen=()=>document.body.classList.contains('tl');
export function setTL(on){ const z=zoom(); document.body.classList.toggle('tl',on); document.getElementById('tlbtn').classList.toggle('on',on); measure(); cam.k=z*kFit; render(); if(on) renderTL(); }
export function renderTL(){
  if(!tlOpen()||!story) return;
  const subs=story.subs, n=subs.length, LW=12, LG=5, lanesW=n? n*(LW+LG)+6 : 0;
  const isSel=(t,v)=> sel&&sel.t===t&&(t==='act'? sel.i===v : t==='beat'? sel.k===v : sel.id===v);
  let h=`<div class="tl-head"><span class="tl-title">Timeline</span><span class="tl-lanes">${subs.map(sp=>`<span class="tl-lh ${isSel('sub',sp.id)?'on':''}" data-sub="${sp.id}" style="background:${sp.col}" title="${esc(sp.name)}">${esc((sp.lead&&ch(sp.lead)?initials(ch(sp.lead).name):sp.name).slice(0,2))}</span>`).join('')}</span><button class="tl-x" data-tlclose title="Hide the timeline">‹</button></div>`;
  h+=`<div class="tl-body" style="--lanes:${lanesW}px">`;
  ACTS.forEach((A,i)=>{
    h+=`<div class="tl-act ${isSel('act',i)?'on':''}" data-act="${i}" style="--ac:${A.col}"><b>${esc(A.n)} · ${esc(A.name)}</b>${story.acts[i].head?`<i>${esc(story.acts[i].head)}</i>`:''}</div>`;
    for(const b of BEATS.filter(b=>b.act===i)){ const d=beatData(b.k);
      h+=`<div class="tl-beat ${isSel('beat',b.k)?'on':''}" data-beat="${b.k}" style="--ac:${A.col}"><div class="tl-bn"><span class="tl-num">${b.i+1}</span>${esc(b.n)}</div>${d.text?`<div class="tl-bt">${esc(d.text)}</div>`:''}`
        + d.scenes.map(s=>`<div class="tl-sc ${isSel('scene',s.id)?'on':''}" data-scene="${s.id}">${esc(s.title||'untitled scene')}</div>`).join('') + `</div>`; }
  });
  h+=`<div class="tl-lanebox"></div><div class="tl-card" hidden></div></div>`;
  TL.innerHTML=h;
  // place each subplot beat against the main beats it runs alongside
  const body=TL.querySelector<HTMLElement>('.tl-body'), box=TL.querySelector<HTMLElement>('.tl-lanebox');
  const segs=BEATS.map(b=>{ const el=body.querySelector<HTMLElement>(`.tl-beat[data-beat="${b.k}"]`); return {b,t:el.offsetTop,h:el.offsetHeight}; });
  const yAt=(a,start)=>{ for(const s of segs){ const b=s.b; if(start? a>=b.s&&a<b.e : a>b.s&&a<=b.e) return s.t+(a-b.s)/(b.e-b.s)*s.h; } return start? segs[0].t : segs[15].t+segs[15].h; };
  let lb=''; const top=segs[0].t, bot=segs[15].t+segs[15].h;
  subs.forEach((sp,j)=>{ const left=`calc(100% - ${lanesW-6-j*(LW+LG)}px)`;
    lb+=`<div class="tl-track" style="left:${left};top:${top}px;height:${bot-top}px;border-color:${sp.col}"></div>`;
    for(const x of sp.beats){ const y1=yAt(x.s,true), y2=yAt(x.e,false);
      lb+=`<div class="tl-sb ${isSel('sb',x.id)||(sel&&sel.t==='scene'&&x.scenes.some(s=>s.id===sel.id))?'on':''}" data-sb="${x.id}" style="left:${left};top:${y1.toFixed(1)}px;height:${Math.max(8,y2-y1-2).toFixed(1)}px;background:${sp.col}">${y2-y1>16?`<span>${BK[x.k].i+1}</span>`:''}</div>`; } });
  box.innerHTML=lb;
  const on=TL.querySelector<HTMLElement>('.tl-body .on'); if(on&&tlScrollTo){ on.scrollIntoView({block:'nearest'}); }
  tlScrollTo=false;
}
export let tlScrollTo=false, tlCardT=0;
export function wantTLScroll(){ tlScrollTo=true; }
// hovering a subplot beat in its lane: a small card beside it with its role, what happens, and its scenes
export function tlCard(id){ const card=TL.querySelector<HTMLElement>('.tl-card'); clearTimeout(tlCardT); if(!card) return;
  if(!id){ tlCardT=setTimeout(()=>{ card.hidden=true; card.dataset.for=''; },180); return; }
  if(card.dataset.for===id&&!card.hidden) return;
  const f=findSb(id), bar=TL.querySelector<HTMLElement>(`.tl-sb[data-sb="${id}"]`); if(!f||!bar) return; const x=f.x, tb=BK[x.k];
  card.dataset.for=id; card.style.setProperty('--sc',f.sp.col);
  card.innerHTML=`<div class="tl-cn" data-sb="${id}">${esc(f.sp.name)}</div><div class="tl-bn" data-sb="${id}"><span class="tl-num" style="background:${f.sp.col}">${tb.i+1}</span>${esc(tb.n)}</div>`
    + `<div class="tl-bt" data-sb="${id}">${esc(x.text||'What happens here?')}</div><div class="tl-dur" data-sb="${id}">During ${esc(duringText(x))}</div>`
    + x.scenes.map(s=>`<div class="tl-sc" data-scene="${s.id}">${esc(s.title||'untitled scene')}</div>`).join('');
  card.hidden=false; card.style.top=Math.max(4,bar.offsetTop-6)+'px'; }
TL.addEventListener('mouseover',(e:any)=>{ const t=targetOf(e.target); setPeek(t);
  const inCard=e.target.closest('.tl-card'), bar=e.target.closest('.tl-sb'); if(bar) tlCard(bar.dataset.sb); else if(inCard) tlCard(inCard.dataset.for); else tlCard(null); });
TL.addEventListener('mouseleave',()=>{ setPeek(null); tlCard(null); });
TL.addEventListener('click',(e:any)=>{ if(e.target.closest('[data-tlclose]')){ setTL(false); return; }
  const t=targetOf(e.target); if(t) open(t); });   // click: fly there and open it
document.getElementById('tlbtn').addEventListener('click',()=>setTL(!tlOpen()));
