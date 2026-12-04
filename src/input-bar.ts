import { fit } from './camera';
import { sample } from './sample';
import { changed, close, open, sel, setSel } from './selection';
import { blank, save, setStory, snap, story, undo } from './store';
import { show, updateVis } from './vis';

/* ================= the Show menu ================= */
export const SHOWBTN=document.getElementById('showbtn'), SHOWMENU=document.getElementById('showmenu');
SHOWBTN.addEventListener('click',(e:any)=>{ e.stopPropagation(); SHOWMENU.classList.toggle('on'); });
SHOWMENU.addEventListener('change',(e:any)=>{ const c=e.target.dataset.show; if(!c) return; show[c]=e.target.checked; SHOWBTN.classList.toggle('on',Object.values(show).some(Boolean)); SHOWBTN.textContent=Object.values(show).some(Boolean)? `Show · ${Object.values(show).filter(Boolean).length}` : 'Show'; updateVis(); });
document.addEventListener('pointerdown',(e:any)=>{ if(!e.target.closest('.showwrap')) SHOWMENU.classList.remove('on'); });

/* ================= input: top bar & keys ================= */
document.getElementById('title').addEventListener('input',(e:any)=>{ story.title=e.target.value; save(); });
document.getElementById('castbtn').addEventListener('click',()=>open({t:'cast'}));
document.getElementById('subbtn').addEventListener('click',()=>open({t:'subs'}));
document.getElementById('fit').addEventListener('click',fit);
document.getElementById('undo').addEventListener('click',undo);
document.getElementById('toastUndo').addEventListener('click',()=>{ undo(); document.getElementById('toast').classList.remove('on'); });
document.getElementById('new').addEventListener('click',()=>{ if(confirm('Start a blank journey? You can undo this.')){ snap(); setStory(blank()); setSel(null); changed(); fit(); } });
document.getElementById('sample').addEventListener('click',()=>{ if(confirm('Load the sample story? You can undo this.')){ snap(); setStory(sample()); setSel(null); changed(); fit(); } });
document.addEventListener('keydown',(e:any)=>{
  const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing){ e.preventDefault(); undo(); return; }
  if(e.key==='Escape'){ if(typing) (document.activeElement as HTMLElement).blur(); else if(sel) close(); else fit(); }
});
