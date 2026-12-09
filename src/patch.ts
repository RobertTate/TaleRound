import { H, VW, cam } from './camera';

/* ================= patch the map instead of replacing it =================
   Each element is matched to the one it was in the last frame (by what it is and what it belongs to),
   so it keeps its place and its transitions. New ones fade in; ones that are gone fade out. */
type Cam = typeof cam;
// what patch keeps on a layer between frames: its elements by key, and the camera it was drawn with
type Layer = Element & { _live?:Map<string,Element>; _cam?:Cam };
type Ghost = SVGGElement & { _cam:Cam };
export const _tpl=document.createElementNS('http://www.w3.org/2000/svg','svg');
export const SIGA=['data-o','data-beat','data-sb','data-scene','data-char','data-act','data-sub','data-sbend','data-sbjoin','data-cast'];
export const sigOf=(n:Element)=> n.tagName+'|'+(n.getAttribute('class')||'').replace(/\b(sel|echo|empty|weak|but|on|enter)\b/g,'').replace(/\s+/g,' ').trim()+'|'+SIGA.map(a=>n.getAttribute(a)||'').join(',');
export function syncAttrs(el:Element,n:Element){
  for(const a of n.attributes) if(el.getAttribute(a.name)!==a.value) el.setAttribute(a.name,a.value);
  for(const a of [...el.attributes]) if(!n.hasAttribute(a.name)) el.removeAttribute(a.name); }
// a ghost drawn with an older camera, moved to where the current camera would put it
export function ghostAt(g:Ghost){ const c=g._cam, s=cam.k/c.k, tx=VW()/2+(c.x-cam.x)*cam.k-VW()/2*s, ty=H/2+(c.y-cam.y)*cam.k-H/2*s; g.setAttribute('transform',`translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${s.toFixed(5)})`); }
export function patch(root:Layer,html:string){
  _tpl.innerHTML=html;
  const live=root._live||new Map<string,Element>(), next=new Map<string,Element>(), seen:Record<string,number>=Object.create(null), entering:Element[]=[];
  let prev:Element|null=null;
  for(const n of [..._tpl.children]){
    const s=sigOf(n), key=s+'#'+(seen[s]=(seen[s]||0)+1); let el=live.get(key);
    if(el){ live.delete(key); syncAttrs(el,n); if(el.innerHTML!==n.innerHTML) el.innerHTML=n.innerHTML; }
    else { el=n; el.classList.add('enter'); entering.push(el); }
    next.set(key,el);
    const want:ChildNode|null= prev? prev.nextSibling : root.firstChild; if(want!==el) root.insertBefore(el,want);
    prev=el; }
  // gone: fade out in a ghost layer that keeps following the camera, so it shrinks or grows with the map as it goes
  if(live.size){ const g=document.createElementNS('http://www.w3.org/2000/svg','g') as Ghost; g.setAttribute('class','ghost'); g._cam=root._cam||{...cam};
    for(const el of live.values()) g.appendChild(el); root.appendChild(g); ghostAt(g); g.getBoundingClientRect(); g.style.opacity='0'; setTimeout(()=>g.remove(),320); }
  for(const g of root.querySelectorAll<Ghost>(':scope>.ghost')) ghostAt(g);
  root._live=next; root._cam={...cam};
  if(entering.length){ getComputedStyle(entering[0]).opacity; for(const el of entering) el.classList.remove('enter'); } }
