import { WEAK, esc, word } from './helpers';
import { currentId, durability, stories } from './library';
import { allScenes, appearances, beatData, ch, concurrent, during, duringText, echoOf, findSb, findScene, initials, sbAppearances, sceneList, subOf } from './model';
import { sel } from './selection';
import { story } from './store';
import { ACTS, ARCH, ASK, BEATS, BK, KINDS, beatsInAct, self, world } from './template';

/* ================= sidebar ================= */
export const PNL=document.getElementById('panel');
// col is a colour or a var(); the soft and mid tints are it at 8% and 40%
export function theme(col){ PNL.style.setProperty('--tc',col); PNL.style.setProperty('--tc-soft',`color-mix(in srgb,${col} 8%,transparent)`); PNL.style.setProperty('--tc-mid',`color-mix(in srgb,${col} 40%,transparent)`); }
export const segHTML=(owner,v)=>`<div class="seg" data-owner="${owner}">${[['therefore','therefore'],['but','but'],['','and then']].map(([k,t])=>`<button data-v="${k}" class="${(v||'')===k?'on':''} ${k==='but'?'but':''} ${k?'':'weak'}">${t}</button>`).join('')}</div>`;
export const fNode=(attr,kind,title,sub='',arrow='→',style='')=>{ const m=/solid (#[0-9a-f]+)/i.exec(style); return `<a href="#" class="fnode" ${attr}><span class="fk">${m?`<i class="fdot" style="background:${m[1]}"></i>`:''}${kind}</span><span class="ft">${title}</span>${sub?`<span class="fsub">${sub}</span>`:''}<span class="jarr">${arrow}</span></a>`; };
export const fCur=(kind,title,sub='',id='')=>`<div class="fnode cur"><span class="fk">${kind}</span><span class="ft" ${id?`id="${id}"`:''}>${title}</span>${sub?`<span class="fsub">${sub}</span>`:''}</div>`;
export const fNone=t=>`<div class="fnode none">${t}</div>`;
export const fPlain=()=>`<div class="flink plain"><div class="fline"></div></div>`;
export const fSeg=(b,note='')=>{ const v=beatData(b.k).next; return `<div class="flink ${v?'':'weak'}" data-peek='${JSON.stringify({t:'beat',k:b.k})}'><div class="fline"></div><div class="fbody">${note?`<div class="fgate">${note}</div>`:''}${segHTML(b.k,v)}</div></div>`; };
export const fLine=(note='')=>`<div class="flink"><div class="fline"></div>${note?`<div class="fbody"><div class="fgate">${note}</div></div>`:''}</div>`;
export const flow=(...parts)=>sec('Where it sits',`<div class="flow">${parts.join('')}</div>`);
export const maskDot=(a,txt,sm?,kind?)=>`<span class="mask ${sm?'sm':''} ${kind&&kind!=='person'?'sq':''}" style="background:${ARCH[a].col}">${esc(txt)}</span>`;
export function head(crumbs,prev,next){
  // crumbs: [[label, attr, colour]] — the last one is where you are
  const cs=crumbs.map(([t,attr,col],j)=> j===crumbs.length-1? `<span class="cur">${col?`<i class="cdot" style="background:${col}"></i>`:''}${esc(t)}</span>` : `<a href="#" ${attr}>${col?`<i class="cdot" style="background:${col}"></i>`:''}${esc(t)}</a><span class="csep">›</span>`).join('');
  const st=(o,ch)=>`<button ${o?o.attr:'disabled'} title="${o?esc(o.tip):''}">${ch}</button>`;
  return `<div class="phead"><div class="crumbs">${cs}</div><div class="stepper">${st(prev,'‹')}${st(next,'›')}</div><button class="xbtn" data-close="1" title="Close (Esc)">×</button></div>`; }
export const storyCrumb=['Story','data-crumb="story"'];
export const actCrumb=i=>[`${ACTS[i].n}: ${ACTS[i].name}`,`data-act="${i}" title="${esc(story.acts[i].head||'')}"`,ACTS[i].col];
export const beatCrumbs=b=>[actCrumb(b.act)];

export function renderPanel(){
  const on=!!sel; document.body.classList.toggle('panel',on);
  if(!on){ PNL.innerHTML=''; return; }
  if(sel.t==='act'){ theme(ACTS[sel.i].col); PNL.innerHTML=actHTML(sel.i); }
  else if(sel.t==='beat'){ const b=BK[sel.k]; theme(ACTS[b.act].col); PNL.innerHTML=beatHTML(b); }
  else if(sel.t==='scene'){ const f=findScene(sel.id); theme(f.x? f.sp.col : ACTS[f.b.act].col); PNL.innerHTML=sceneHTML(f); }
  else if(sel.t==='subs'){ theme('var(--neutral)'); PNL.innerHTML=subsHTML(); }
  else if(sel.t==='stories'){ theme('var(--neutral)'); PNL.innerHTML=storiesHTML(); }
  else if(sel.t==='sub'){ const sp=subOf(sel.id); theme(sp.col); PNL.innerHTML=subHTML(sp); }
  else if(sel.t==='sb'){ const f=findSb(sel.id); theme(f.sp.col); PNL.innerHTML=sbHTML(f); }
  else if(sel.t==='cast'){ theme('var(--accent)'); PNL.innerHTML=castHTML(); }
  else if(sel.t==='char'){ const C=ch(sel.id); theme(ARCH[C.arch].col); PNL.innerHTML=charHTML(C); }
  // keep the breadcrumb, arrows, close button and the kind pill in view while the panel scrolls
  // order: crumbs (ending in this item's name), its editable text, then its pill and the level above
  const ph=PNL.querySelector('.phead'), kr=PNL.querySelector('.kindrow'); if(ph){ const st=document.createElement('div'); st.className='stick'; ph.before(st); st.append(ph); PNL.querySelectorAll('.stk').forEach(n=>st.append(n)); if(kr){ st.append(kr); const cl=PNL.querySelector('.ctxline'); if(cl) kr.append(cl); } st.classList.toggle('stuck',PNL.scrollTop>2); }
  PNL.querySelectorAll('textarea.grow').forEach(grow);
  renderBar();
}
export function grow(t){ t.style.height='auto'; t.style.height=t.scrollHeight+2+'px'; }

/* ---------- one template for every panel ----------
   1. pinned top: breadcrumb (ending in this item's name), its one editable field, its pill
   2. "About …": reference text, folded away
   3. Where it sits: before / this / after
   4. What's inside: the level below, in a tinted card
   5. Related: who's here, what else is happening
   6. Notes
   7. Delete, as a quiet link at the very bottom */
export function panelTop(crumbs,prev,next,pill,field=''){ return head(crumbs,prev,next)+field+`<div class="kindrow"><span class="kind">${pill}</span></div>`; }
export const storyField=(attrs,val,ph)=>`<textarea class="story grow stk" ${attrs} rows="1" placeholder="${ph}">${esc(val)}</textarea>`;
export const nameField=(id,val,ph)=>`<input class="namef stk" id="${id}" value="${esc(val)}" placeholder="${ph}">`;
export const warnField=t=>`<div class="warn stk ${WEAK.test(t)?'on':''}" id="pw">This opens like “and then”. Make it a consequence (therefore) or a complication (but).</div>`;
export const about=(title,inner)=>`<details class="more"><summary>${title}</summary><div class="morebody">${inner}</div></details>`;
export const sec=(title,body)=>`<section class="sec"><h4>${title}</h4>${body}</section>`;
export const notes=(attrs,val,ph)=>sec('Notes',`<textarea ${attrs} placeholder="${ph}">${esc(val)}</textarea>`);
export const danger=(attr,label)=>`<div class="dz"><a href="#" ${attr}>${label}</a></div>`;
// what's inside: a tinted card with a count and (optionally) an add button
export function kidCard(title,n,add,body){
  return `<div class="kidcard"><div class="sch"><span class="sct">${title}</span>${n?`<span class="scn">${n}</span>`:''}${add||''}</div>${body}</div>`; }
// one row in any list of things you can open: a numbered dot, a title, a line under it
export const kidRow=(attr,dot,title,sub,extra='')=>`<li ${attr} title="Open"><span class="sdot" ${dot.col?`style="background:${dot.col}"`:''}>${dot.t}</span><span class="stitle ${title?'':'empty'}">${title||'untitled'}${sub?`<small>${sub}</small>`:''}</span>${extra}<span class="jarr">→</span></li>`;
export const kidList=rows=>`<ol class="scenes">${rows.join('')}</ol>`;
export const kidEmpty=t=>`<div class="scenes-empty">${t}</div>`;
export const beatDot=b=> `<span class="sdot" style="background:${ACTS[b.act].col}">${b.i+1}</span>`;
export const castDots=cast=>`<span style="display:inline-flex">${cast.slice(0,4).map(x=>{ const C=ch(x.c); return C? `<span class="mask sm" style="background:${ARCH[x.m].col};margin-left:-4px;border:1.5px solid var(--ring)" title="${esc(C.name)} as ${ARCH[x.m].n}">${esc(initials(C.name))}</span>` : ''; }).join('')}</span>`;
export const beatAbout=(b,extra='')=>{ const mir=b.mir&&BK[b.mir];
  return about('About this beat',`<p class="lead">${b.g}</p>${(b.l||[]).map(p=>`<p>${esc(p)}</p>`).join('')}<div class="ctx"><span class="ctxchip">${world(b.a)}</span><span class="ctxchip">${self(b.a)}</span>${mir?`<a href="#" class="ctxchip mir" data-beat="${mir.k}" title="The beat across the circle that echoes this one">Mirrors ${esc(mir.n)} ↔</a>`:''}</div>${extra}`); };
export const scenesCard=(list,owner)=>kidCard('Scenes in this beat',list.length,`<button class="scadd" data-addscene="${owner}">+ Add scene</button>`,
  list.length? kidList(list.map((s,i)=>kidRow(`data-scene="${s.id}"`,{t:i+1},esc(s.title),''))) : kidEmpty('No scenes yet. What moments do we actually see in this beat?'));

/* ---------- ACT ---------- */
export function actHTML(i){
  const A=ACTS[i], st=j=>j>=0&&j<4? {attr:`data-act="${j}"`,tip:`${ACTS[j].n}: ${ACTS[j].name}`} : null;
  let h=panelTop([storyCrumb,actCrumb(i)],st(i-1),st(i+1),`Act ${i+1} of 4`,storyField(`data-acthead="${i}"`,story.acts[i].head,'What is true for your hero in this act? A state, not an event.'));
  const a0=90*i, a1=a0+90, chips=[...new Set([world(a0+1),world(a1-1)]),...new Set([self(a0+1),self(a1-1)])];
  h+=about('About this act',`<p class="lead">${A.guide}</p><div class="ctx">${chips.map(t=>`<span class="ctxchip">${t}</span>`).join('')}</div>`);
  const aNode=j=>fNode(`data-act="${j}"`,`${j<i?'Before':'After'} · ${ACTS[j].n}`,ACTS[j].name,story.acts[j].head?`<i>${esc(story.acts[j].head)}</i>`:'',j<i?'↑':'↓',`border-left:4px solid ${ACTS[j].col}`);
  h+=flow(i>0? aNode(i-1) : fNone('The journey begins here.'), fPlain(),
    fCur(`This act · ${i+1} of 4`,A.name,story.acts[i].head?`<i>${esc(story.acts[i].head)}</i>`:''), fPlain(),
    i<3? aNode(i+1) : fNone('The circle closes here, ready to turn again.'));
  const bs=beatsInAct(i), rows=[];
  bs.forEach((b,j)=>{ const d=beatData(b.k);
    rows.push(kidRow(`data-beat="${b.k}"`,{t:b.i+1},esc(b.n),esc(d.text||'not written yet'),d.cast.length?castDots(d.cast):''));
    if(j<bs.length-1) rows.push(`<li class="sconn">${word(d.next)}</li>`); });
  h+=kidCard('Beats in this act',bs.length,'',kidList(rows));
  h+=notes(`data-actnote="${i}"`,story.acts[i].notes,'What has to be true by the end of this act?');
  return h;
}

/* ---------- BEAT ---------- */
export function beatHTML(b){
  const d=beatData(b.k), pb=BEATS[b.i-1], nb=BEATS[b.i+1];
  const st=o=>o? {attr:`data-beat="${o.k}"`,tip:o.n} : null;
  let h=panelTop([storyCrumb,...beatCrumbs(b),[b.n]],st(pb),st(nb),`Beat ${b.i+1} of 16`,storyField('id="pt"',d.text,'What happens here, in your story?')+warnField(d.text));
  h+=beatAbout(b);
  const bNode=(o,kind,arrow)=>fNode(`data-beat="${o.k}"`,`${kind} · Beat ${o.i+1}`,esc(o.n),beatData(o.k).text?`<i>${esc(beatData(o.k).text)}</i>`:'',arrow,`border-left:4px solid ${ACTS[o.act].col}`);
  h+=flow(pb? bNode(pb,'Before','↑') : fNone('The journey opens here.'), pb? fSeg(pb) : fPlain(),
    fCur(`This beat · ${b.i+1} of 16`,esc(b.n),`<i id="flowcur">${esc(d.text)}</i>`), nb? fSeg(b) : fPlain(),
    nb? bNode(nb,'After','↓') : fNone('The circle closes here.'));
  h+=scenesCard(d.scenes,b.k);
  // related: who's here, and any subplot beats running alongside
  h+=whoCard(d,b);
  const co=concurrent(b);
  if(co.length) h+=sec('Also happening now',co.map(({sp,x})=>{ const ec=echoOf(x);
    return `<div class="alsorow" data-sb="${x.id}"><span class="subdot" style="background:${sp.col}">${BK[x.k].i+1}</span><span class="nm">${esc(BK[x.k].n)}${ec?` <span class="shift">${ec==='same'?'echo':'mirror'}</span>`:''}<small>${esc(sp.name)}${x.text?' · '+esc(x.text):''}</small></span><span class="jarr">→</span></div>`; }).join(''));
  h+=notes('id="pn"',d.notes,'Why does this matter? What changes?');
  return h;
}
// who's here, with the masks they wear: the same card for a main beat (d=its data) and a subplot beat (d=the beat itself)
export function whoCard(d,b){
  let who='';
  d.cast.forEach((x,j)=>{ const C=ch(x.c); if(!C) return; const shifted= x.m!==C.arch;
    who+=`<div class="castrow" data-char="${C.id}">${maskDot(x.m,initials(C.name),false,C.kind)}<span class="nm" data-char="${C.id}">${esc(C.name)}<small>${C.kind&&C.kind!=='person'?KINDS[C.kind].n+(shifted?' · ':''):''}${shifted?`<span class="shift">wears a different mask</span> · usually ${ARCH[C.arch].n}`:''}</small></span><select data-mask="${j}" title="The archetype mask they wear in this beat">${Object.entries(ARCH).map(([k,A])=>`<option value="${k}" ${k===x.m?'selected':''}>${A.n}</option>`).join('')}</select><button class="rm" data-uncast="${j}" title="Remove from this beat">×</button></div>`; });
  who+=`<div class="addrow">${castPicker('',true)}</div>`;
  const hints=b.m.filter(m=>!d.cast.some(x=>x.m===m) && !(d.skip||[]).includes(m));   // masks this beat often calls for: a nudge, never a requirement
  if(hints.length) who+=`<div class="hints"><span class="hl">Often here</span>${hints.map(m=>`<span class="hint" data-arch="${m}" title="${esc(ASK[m])} Optional: not every beat needs every mask.">${maskDot(m,ARCH[m].n[0],true)}${ARCH[m].n}${castPicker(m)}<button class="hx" data-skip="${m}" title="Not in this beat">×</button></span>`).join('')}</div>`;
  return sec("Who's here",who); }

export function castPicker(mask,general=false){
  return `<select data-castfor="${mask}" class="${general?'':'mini'}"><option value="">${general?'+ Add someone or something…':'who?'}</option>${story.chars.length?`<optgroup label="Cast">${story.chars.map(C=>`<option value="${C.id}">${esc(C.name)}</option>`).join('')}</optgroup>`:''}<optgroup label="New">${Object.entries(KINDS).map(([k,K])=>`<option value="__new:${k}">+ New ${K.n.toLowerCase()}…</option>`).join('')}</optgroup></select>`; }

/* ---------- SCENE ---------- */
export function sceneHTML(f){
  // a scene belongs to a main beat or to a subplot beat; the panel reads the same either way
  const {b,s,j}=f, sub=!!f.x, sc=sceneList(f), d= sub? f.x : beatData(b.k);
  const pool= sub? f.sp.beats.flatMap(x=>x.scenes.map(s=>({s}))) : allScenes(), gi=pool.findIndex(x=>x.s.id===s.id), ps=pool[gi-1], ns=pool[gi+1];
  const st=o=>o? {attr:`data-scene="${o.s.id}"`,tip:o.s.title||'untitled scene'} : null;
  const own= sub? `data-sb="${f.x.id}"` : `data-beat="${b.k}"`;
  let h=panelTop([storyCrumb,...(sub? [subCrumb(f.sp)] : beatCrumbs(b)),[b.n,own+` title="${esc(d.text)}"`],[s.title||'untitled scene']],st(ps),st(ns),
    `Scene ${j+1} of ${sc.length}`,storyField('id="pt"',s.title,'One line: what do we see?'));
  const sj= sub? f.sp.beats.indexOf(f.x) : -1, nx= sub? f.sp.beats[sj+1] : BEATS[b.i+1];
  const nextNode= !nx? fNone(sub? 'This subplot resolves here.' : 'The end of the journey.')
    : sub? fNode(`data-sb="${nx.id}"`,`Next in ${esc(f.sp.name)} · ${BK[nx.k].i+1}`,esc(BK[nx.k].n),nx.text?`<i>${esc(nx.text)}</i>`:'','↓',`border-left:4px solid ${f.sp.col}`)
    : fNode(`data-beat="${nx.k}"`,`Next beat · ${nx.i+1}`,esc(nx.n),beatData(nx.k).text?`<i>${esc(beatData(nx.k).text)}</i>`:'','↓',`border-left:4px solid ${ACTS[nx.act].col}`);
  h+=flow(j>0? fNode(`data-scene="${sc[j-1].id}"`,`Before · Scene ${j}`,esc(sc[j-1].title||'untitled scene'),'','↑') : fNode(own,'Opens the beat',esc(b.n),d.text?`<i>${esc(d.text)}</i>`:'','↑'),
    fLine(), fCur(`This scene · ${j+1} of ${sc.length}`,`<span id="flowcur">${esc(s.title||'untitled scene')}</span>`),
    j<sc.length-1? fLine() : nx? fLine(`End of the beat, ${word(d.next)} into the next`) : fPlain(),
    j<sc.length-1? fNode(`data-scene="${sc[j+1].id}"`,`After · Scene ${j+2}`,esc(sc[j+1].title||'untitled scene'),'','↓') : nextNode);
  h+=notes('id="pn"',s.notes,'What do we see? Who wants what in this scene?');
  h+=danger(`data-delscene="${s.id}"`,'Delete this scene');
  return h;
}

/* ---------- CAST ---------- */
export function castHTML(){
  let h=panelTop([storyCrumb,['Cast & archetypes']],null,null,`Cast · ${story.chars.length}`);
  h+=about('About archetypes',`<p class="lead">Archetypes are <b>masks, not people</b>. Each member of the cast usually wears one, but can put on another for a beat: the ally who turns out to be a shapeshifter, the guardian who becomes a mentor.</p><p>A mask doesn't have to be a person: a storm can be a threshold guardian, a plague a shadow.</p>`);
  const add=`<select class="scadd" data-addcharsel="1"><option value="">+ Add…</option>${Object.entries(KINDS).map(([k,K])=>`<option value="${k}">${K.n}</option>`).join('')}</select>`;
  h+=kidCard('Your cast',story.chars.length,add, story.chars.length? `<div class="rows">${story.chars.map(C=>{ const ap=appearances(C.id), shifts=new Set(ap.map(x=>x.m)).size>1;
    return `<div class="castrow open" data-char="${C.id}">${maskDot(C.arch,initials(C.name),false,C.kind)}<span class="nm">${esc(C.name)}<small>${C.kind&&C.kind!=='person'?KINDS[C.kind].n+' · ':''}${ARCH[C.arch].n} · in ${ap.length} beat${ap.length===1?'':'s'}${shifts?' · <span class="shift">shifts masks</span>':''}</small></span><span class="jarr">→</span></div>`; }).join('')}</div>` : kidEmpty('No one yet. Add your hero first.'));
  let masks='';
  for(const [k,A] of Object.entries(ARCH)){ const wearers=[...new Set(BEATS.flatMap(b=>beatData(b.k).cast.filter(x=>x.m===k).map(x=>x.c)))].map(ch).filter(Boolean);
    const calls=BEATS.filter(b=>b.m.includes(k));
    masks+=`<div class="archrow" data-arch="${k}">${maskDot(k,A.n[0])}<div class="ad"><b>${A.n}</b>${A.d}${calls.length?`<div class="often">Often found at: ${calls.map(b=>`<a href="#" data-beat="${b.k}">${esc(b.n)}</a>`).join(', ')}</div>`:''}<div class="who">${wearers.length? wearers.map(C=>`<a href="#" data-char="${C.id}">${esc(C.name)}</a>`).join('') : '<span class="none">Nothing wears this mask yet</span>'}</div></div></div>`; }
  h+=sec('The eight masks',masks);
  return h;
}
export function charHTML(C){
  const i=story.chars.indexOf(C), st=o=>o? {attr:`data-char="${o.id}"`,tip:o.name} : null, K=KINDS[C.kind||'person'];
  let h=panelTop([storyCrumb,['Cast','data-cast="1"'],[C.name]],st(story.chars[i-1]),st(story.chars[i+1]),K.n,nameField('cn',C.name,'Name'));
  h+=about(`About the ${ARCH[C.arch].n} mask`,`<p class="lead">${ARCH[C.arch].d}</p>`);
  h+=sec('What and who',`<div class="pair"><label>What is it?<select data-charkind="1">${Object.entries(KINDS).map(([k,X])=>`<option value="${k}" ${k===(C.kind||'person')?'selected':''}>${X.n}</option>`).join('')}</select></label><label>Usual mask<select data-charArch="1">${Object.entries(ARCH).map(([k,A])=>`<option value="${k}" ${k===C.arch?'selected':''}>${A.n}</option>`).join('')}</select></label></div>`);
  const ap=appearances(C.id); let last=null;
  // their journey: every beat they're in, main plot and subplots, in story order (a mask change is marked along the main plot)
  const sap=sbAppearances(C.id), rows=[...ap.map(a=>({at:a.b.s,a})), ...sap.map(s=>({at:s.x.s,s}))].sort((p,q)=>p.at-q.at);
  h+=kidCard('Their journey',rows.length,'', rows.length? kidList(rows.map(({a,s}:any)=>{
      if(s){ const {sp,x,m}=s; return kidRow(`data-sb="${x.id}"`,{t:BK[x.k].i+1,col:sp.col},esc(BK[x.k].n),`${esc(sp.name)}${x.text?' · '+esc(x.text):''}`,maskDot(m,ARCH[m].n[0],true)); }
      const {b,m}=a, shift= last&&last!==m; last=m;
      return kidRow(`data-beat="${b.k}"`,{t:b.i+1,col:ACTS[b.act].col},esc(b.n),esc(beatData(b.k).text||''),`${shift?`<span class="shift">→ ${ARCH[m].n}</span>`:''}${maskDot(m,ARCH[m].n[0],true)}`); }))
    : kidEmpty('Not in any beat yet. Open a beat and add them under “Who\'s here”.'));
  h+=notes('id="cnotes"',C.notes,C.kind&&C.kind!=='person'?'What is it? What does it do to the hero?':'Who are they? What do they want?');
  h+=danger(`data-delchar="${C.id}"`,`Delete this ${K.n.toLowerCase()}`);
  return h;
}

/* ---------- SUBPLOTS ---------- */
export let pickerOpen=false;   // keep "Choose its beats" open while you tick several
export function setPickerOpen(v){ pickerOpen=v; }
export const subsCrumb=['Subplots','data-subs="1"'];
export const subCrumb=sp=>{ const L=ch(sp.lead); return [sp.name,`data-sub="${sp.id}" title="${L?esc(L.name)+'\x27s journey':''}"`,sp.col]; };
export const subsAbout=()=>about('About subplots',`<p class="lead">A subplot is a smaller journey of its own, on a ring inside the main one.</p><p>Pick only the beats it needs, then drag each to <b>when</b> it happens. A beat's role in its own arc and its moment in the main plot can differ: a friend's Defining Ordeal can land during the hero's Trials.</p>`);
export function subsHTML(){
  let h=panelTop([storyCrumb,['Subplots']],null,null,`Subplots · ${story.subs.length}`);
  h+=subsAbout();
  h+=kidCard('Subplots in this story',story.subs.length,`<button class="scadd" data-addsub="1">+ New subplot</button>`,
    story.subs.length? kidList(story.subs.map(sp=>{ const L=ch(sp.lead), n=sp.beats.length;
      return kidRow(`data-sub="${sp.id}"`,{t:n,col:sp.col},esc(sp.name),`${L?esc(L.name)+' · ':''}${n} beat${n===1?'':'s'}`); }))
    : kidEmpty('No subplots yet.'));
  return h; }
export function subHTML(sp){
  const i=story.subs.indexOf(sp), st=o=>o? {attr:`data-sub="${o.id}"`,tip:o.name} : null;
  let h=panelTop([storyCrumb,subsCrumb,[sp.name]],st(story.subs[i-1]),st(story.subs[i+1]),'Subplot',nameField('sn',sp.name,'Name this subplot'));
  h+=subsAbout();
  const rows=[];
  sp.beats.forEach((x,j)=>{ const ec=echoOf(x);
    rows.push(kidRow(`data-sb="${x.id}"`,{t:BK[x.k].i+1},esc(BK[x.k].n),`${esc(x.text||'not written yet')}</small><small class="dur">during ${esc(duringText(x))}${ec?` · ${ec==='same'?'echo':'mirror'}`:''}`,(x.cast||[]).length?castDots(x.cast):''));
    if(j<sp.beats.length-1) rows.push(`<li class="sconn">${word(x.next)}</li>`); });
  let pick=''; ACTS.forEach((A,ai)=>{ pick+=`<div class="tplact">${A.n}: ${A.name}</div><div class="tplgrid">`;
    beatsInAct(ai).forEach(b=>{ const on=sp.beats.some(x=>x.k===b.k);
      pick+=`<label class="tpl ${on?'on':''}"><input type="checkbox" data-tplk="${b.k}" ${on?'checked':''}><span class="tn">${b.i+1} · ${esc(b.n)}</span></label>`; });  pick+=`</div>`; });
  h+=kidCard('Its beats',sp.beats.length,'',(rows.length? kidList(rows) : kidEmpty('No beats yet. Choose some below.'))
    +`<details class="picker" ${sp.beats.length&&!pickerOpen?'':'open'}><summary>Choose its beats</summary><div class="hint2">Four or five is usually plenty. A new beat starts alongside its main-plot twin; on the map, drag it to move it or drag its ends to stretch it.</div>${pick}</details>`);
  h+=sec('Whose journey',`<select data-sublead="1"><option value="">No one in particular</option>${story.chars.map(C=>`<option value="${C.id}" ${C.id===sp.lead?'selected':''}>${esc(C.name)}</option>`).join('')}</select>`);
  h+=notes('id="snotes"',sp.notes,'What does this subplot add to the main story?');
  h+=danger(`data-delsub="${sp.id}"`,'Delete this subplot');
  return h; }
export function sbHTML(f){
  const {sp,x,j}=f, b=BK[x.k], dur=during(x), px=sp.beats[j-1], nx=sp.beats[j+1], ec=echoOf(x), n=sp.beats.length;
  const st=o=>o? {attr:`data-sb="${o.id}"`,tip:BK[o.k].n} : null;
  let h=panelTop([storyCrumb,subCrumb(sp),[b.n]],st(px),st(nx),`Beat ${j+1} of ${n}`,storyField('id="pt"',x.text,'What happens here, in this subplot?')+warnField(x.text));
  h+=beatAbout(b,`<p class="tip">On the map, drag the band to move it in time, or drag either end to stretch it.</p>`);
  const sNode=(o,kind,arrow)=>fNode(`data-sb="${o.id}"`,`${kind} · ${BK[o.k].i+1}`,esc(BK[o.k].n),o.text?`<i>${esc(o.text)}</i>`:'',arrow,`border-left:4px solid ${sp.col}`);
  const sSeg=o=>`<div class="flink ${o.next?'':'weak'}" data-peek='${JSON.stringify({t:'sb',id:o.id})}'><div class="fline"></div><div class="fbody">${segHTML('sb:'+o.id,o.next)}</div></div>`;
  h+=flow(px? sNode(px,'Before','↑') : fNone('This subplot opens here.'), px? sSeg(px) : fPlain(),
    fCur(`This beat · ${j+1} of ${n}`,esc(b.n),`<i id="flowcur">${esc(x.text)}</i>`), nx? sSeg(x) : fPlain(),
    nx? sNode(nx,'After','↓') : fNone('This subplot resolves here.'));
  h+=scenesCard(x.scenes,'sb:'+x.id);
  h+=whoCard(x,b);
  const mm=dur.find(m=>BK[x.k].mir===m.k);
  h+=sec('Happens during',`<div class="during">${dur.map(mb=>fNode(`data-beat="${mb.k}"`,`Main plot · Beat ${mb.i+1}`,esc(mb.n),beatData(mb.k).text?`<i>${esc(beatData(mb.k).text)}</i>`:'','→',`border-left:4px solid ${ACTS[mb.act].col}`)).join('')}</div>`
    +(ec? `<div class="echo">${ec==='same'? `An echo: this runs alongside the main plot's own ${esc(b.n)}, so both journeys hit the same note at once.` : `A mirror: this runs alongside ${esc(mm.n)}, the main plot's mirror of ${esc(b.n)}.`}</div>` : ''));
  h+=notes('id="pn"',x.notes,'How does this push on the main plot?');
  h+=danger(`data-delsb="${x.id}"`,'Remove from this subplot');
  return h; }

/* ---------- STORIES: every story saved in this browser ---------- */
const ago=t=>{ const s=(Date.now()-t)/1000; if(s<60) return 'just now'; const m=s/60; if(m<60) return `${Math.floor(m)} min ago`; const h=m/60; if(h<24) return `${Math.floor(h)} hour${h<2?'':'s'} ago`; const d=h/24; if(d<7) return `${Math.floor(d)} day${d<2?'':'s'} ago`; return new Date(t).toLocaleDateString(); };
const whereStoriesLive=()=>about('Where your stories live',`<p class="lead">Your stories are saved in this browser, on this device. Nothing is sent anywhere.</p><p>To keep a backup, or to move a story to another browser or computer, export it as a <b>.taleround</b> file, then import it there.</p>`
  +`<p class="tip">${durability==='persisted'? 'This browser has agreed to keep them, even when it runs low on space.' : durability==='memory'? '<b>This browser isn\'t letting TaleRound save</b> (a private window, perhaps), so your stories will be gone when you close the tab. Export the ones you want to keep.' : 'This browser may clear them if it ever runs very low on space, so export the ones that matter.'}</p>`);
// export a story: as a .taleround file, or for LegendKeeper
const exportMenu=(id,cls,label)=>`<select class="${cls}" data-exportas="${id}" title="Export this story"><option value="">${label}</option><option value="taleround">TaleRound file (.taleround)</option><option value="lk">LegendKeeper (.lk)</option></select>`;
export function storiesHTML(){
  let h=panelTop([['Your stories']],null,null,`Stories · ${stories.length}`);
  h+=whereStoriesLive();
  const add=`<select class="scadd" data-newstory="1"><option value="">+ New…</option><option value="blank">Blank story</option><option value="sample">Sample story</option></select>`;
  h+=kidCard('Your stories',stories.length,add, kidList(stories.map(m=>{ const cur=m.id===currentId;
    return kidRow(`data-story="${m.id}" class="${cur?'cur':''}"`,{t:esc(initials(m.title||'?'))},esc(m.title||'Untitled'),`${cur?'Open now · ':''}edited ${ago(m.updated)}`,
      `${exportMenu(m.id,'rowbtn','Export…')}<button class="rm" data-delstory="${m.id}" title="Delete this story">×</button>`); })));
  h+=sec('Move stories in and out',`<div class="iorow"><button class="iobtn" data-import="1">Import a story…</button>${exportMenu(currentId,'iobtn','Export the open story…')}</div><p class="tip">You can also drop a .taleround file anywhere on the page. A LegendKeeper (.lk) file imports into LegendKeeper as a page for the story, with its acts, beats, scenes, subplots and cast nested under it.</p>`);
  return h; }

/* ---------- top bar ---------- */
export function renderBar(){
  const t=document.getElementById('title') as HTMLInputElement; if(document.activeElement!==t) t.value=story.title;
  document.getElementById('castdots').innerHTML=story.chars.slice(0,6).map(C=>`<i style="background:${ARCH[C.arch].col}"></i>`).join('');
  document.getElementById('castbtn').classList.toggle('on',!!sel&&(sel.t==='cast'||sel.t==='char'));
  document.getElementById('subbtn').classList.toggle('on',!!sel&&/^(subs?|sb)$/.test(sel.t));
  document.getElementById('storiesbtn').classList.toggle('on',!!sel&&sel.t==='stories');
}
