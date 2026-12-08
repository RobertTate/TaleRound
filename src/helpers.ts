/* ================= helpers ================= */
const ESC:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'};
export const esc=(s:unknown)=>String(s??'').replace(/[&<>"]/g,c=>ESC[c]);
export const trunc=(s:string,n:number)=>s.length>n? s.slice(0,n-1)+'…' : s;
export function wrapLines(s:unknown,n:number,max=3){ const w=String(s).split(/\s+/), out:string[]=[]; let cur='';
  for(const x of w){ if(cur && (cur+' '+x).length>n){ out.push(cur); cur=x; } else cur=cur? cur+' '+x : x; }
  if(cur) out.push(cur);
  if(out.length>max){ const keep=out.slice(0,max); keep[max-1]=trunc(out.slice(max-1).join(' '),n); return keep; } return out; }
export const WEAK=/^\s*(and then|then|and|after that|next|later|meanwhile)\b/i;
export const word=(v:string)=> v==='therefore'?'<span class="cw">therefore</span>' : v==='but'?'<span class="cw but">but</span>' : '<span class="cw weak">and then?</span>';
export const cycle=(v:string)=> v==='therefore'?'but' : v==='but'?'' : 'therefore';
let toastT=0;
export function toast(msg:string,canUndo=true){ const t=document.getElementById('toast')!; document.getElementById('toastMsg')!.textContent=msg; document.getElementById('toastUndo')!.style.display=canUndo?'':'none'; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),3200); }
