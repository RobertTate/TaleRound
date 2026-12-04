import { H, P, R, S, VW, W, angleAt, arc, cam, frontG, lvl, measure, onScreen, rad, sceneAngle, sector, subOff, worldG, zoom } from './camera';
import { esc, trunc, wrapLines } from './helpers';
import { beatData, ch, duringText, echoOf, findScene, initials, midOf, spanOf, touches } from './model';
import { patch } from './patch';
import { renderPeek } from './peek';
import { sel, selBeat } from './selection';
import { story } from './store';
import { ACTS, ARCH, BEATS, BK } from './template';
import { setAuto, updateVis } from './vis';

// zoomed out, subplots stay hidden unless you are working on one
export const subsVisible=()=> lvl()>0 || !!sel&&(/^(subs?|sb)$/.test(sel.t) || (sel.t==='scene'&&!!(findScene(sel.id)||{}).x));
// band thickness grows with the zoom, as far as the gap between rings allows
export const bandW=()=>Math.max(12,Math.min(22,R*cam.k*.05)), subW=()=>Math.max(7,Math.min(16,R*cam.k*.09*.55));
export function render(){
  if(!story) return;   // nothing to draw until the library has opened a story
  if(!W) measure();
  const L=lvl(), k=cam.k, c=S(0,0), rR=R*k, out=rR+(L?120:40);   // act backgrounds: a circle just past the ring (zoomed in, just past the labels)
  let back='', mid='', top='', labels='', hub='';   // back + mid sit under the hover highlights; labels, top and hub sit above them
  const sb=selBeat(), sAct= sel&&sel.t==='act'? sel.i : -1;
  // Everything on the map carries data-o: the keys of what it belongs to (b-beat, s-subplot beat, c-scene, u-subplot, a-act).
  // Details (class dt + a k-category) stay hidden until what they belong to is hovered, open, or switched on in the Show menu.
  // act quadrants
  ACTS.forEach((A,i)=>{ back+=`<path class="wedge ${sAct===i?'sel':''}" data-act="${i}" fill="${A.col}" d="${sector(90*i,90*i+90,0,out)}"/>`; });
  // the two axes: world (known / unknown) and self (old / new)
  const ax=(a)=>{ const p=P(a,out-rR), q=P(a+180,out-rR); return `<line class="axis" x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}"/>`; };
  back+=ax(0)+ax(90);
  // axis labels sit above the act highlights, on a soft pill that shows while an act is hovered or open
  if(L>0){ const al=(a,t)=>{ const p=P(a,-rR*.42), w=t.length*7.7+(a%180?18:34); return `<g class="axg"><rect class="axp" x="${(p.x-w/2).toFixed(1)}" y="${(p.y-10).toFixed(1)}" width="${w.toFixed(1)}" height="20" rx="10"/><text class="axl" x="${p.x.toFixed(1)}" y="${(p.y+4).toFixed(1)}" text-anchor="middle">${t}</text></g>`; };
    labels+=al(0,'THE KNOWN')+al(180,'THE UNKNOWN')+al(90,'THE OLD SELF')+al(270,'THE NEW SELF'); }
  // acts as quiet two-line labels in their quadrant (no pill): ACT 1 over its name, in the act's colour; with room, what is true for the hero in this act underneath
  if(rR>130) ACTS.forEach((A,i)=>{ const p=P(45+90*i,-rR*.56), on=sAct===i, hd=story.acts[i].head||'';
    const hl= rR>200&&hd? wrapLines(hd,Math.round(Math.max(20,Math.min(34,rR*.075))),3) : [], sh=hl.length*14, y0=p.y-sh/2;
    const w=Math.max(A.name.length*7.2,44,...hl.map(t=>t.length*5.9))+16;
    hub+=`<g class="actchip ${on?'sel':''}" data-act="${i}" data-o="a-${i}" transform="translate(${p.x.toFixed(1)},${y0.toFixed(1)})"><rect class="ah" x="${(-w/2).toFixed(1)}" y="-19" width="${w.toFixed(1)}" height="${36+sh}" rx="8" fill="${A.col}"/><text class="an" text-anchor="middle" y="-4" fill="${A.col}">${esc(A.n.toUpperCase())}</text><text class="at" text-anchor="middle" y="11" fill="${A.col}">${esc(A.name)}</text></g>`;
    hl.forEach((t,j)=>{ hub+=`<text class="acthead" data-act="${i}" data-o="a-${i}" x="${p.x.toFixed(1)}" y="${(y0+29+j*14).toFixed(1)}" text-anchor="middle">${esc(t)}</text>`; }); });
  if(onScreen(c,80)){ const n=story.chars.length;
    hub+=`<g class="hub" data-cast="1" data-o="h" transform="translate(${c.x.toFixed(1)},${c.y.toFixed(1)})"><circle r="38" fill="#fff" stroke="${sel&&(sel.t==='cast'||sel.t==='char')?'var(--ink)':'#d6d2c8'}" stroke-width="1.5"/>`
      + `<text text-anchor="middle" y="-1" font-size="12" font-weight="650" fill="#1d1d1f">Cast</text><text text-anchor="middle" y="13" font-size="10.5" fill="#6e6c66">${n} in cast</text></g>`; }
  mid+=`<circle class="ring" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${rR.toFixed(1)}"/>`;
  const bw=bandW();
  // label boxes already placed this frame, so later labels can step around them
  const boxes=[], boxAt=(x,anchor,w,y1,y2)=>{ const x1= anchor==='start'? x : anchor==='end'? x-w : x-w/2; return {x1,x2:x1+w,y1,y2}; }, hits=b=>boxes.some(o=>b.x1<o.x2&&b.x2>o.x1&&b.y1<o.y2&&b.y2>o.y1);
  // BEATS: fixed bands around the ring, four to an act
  for(const b of BEATS){
    const d=beatData(b.k), isSel=sb===b, g=.7, ob='b-'+b.k;
    mid+=`<path class="band ${isSel?'sel':''}" data-o="${ob}" d="${arc(b.s+g,b.e-g)}" stroke="${ACTS[b.act].col}" stroke-width="${bw}"/>`;
    mid+=`<path class="bandhit" data-beat="${b.k}" data-o="${ob}" d="${arc(b.s+g,b.e-g)}" stroke-width="${bw+14}"><title>${esc(b.n)}</title></path>`;
    // the beat's node
    const p=P(b.a), nr= L===0? 9 : 11, col=ACTS[b.act].col;
    let row=null;   // zoomed in: the cast sits in a row with the beat's label, outside the ring, clear of the scenes inside it
    if(onScreen(p)){
      top+=`<g class="node ${isSel?'sel':''}" data-beat="${b.k}" data-o="${ob}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><circle class="nb" r="${nr}" fill="${col}"/><text text-anchor="middle" y="3.5">${b.i+1}</text></g>`;
      // label outside the ring: the name always sits next to the node; what happens in your story is a detail, further out
      const lp=P(b.a,nr+12), dx=Math.sin(rad(b.a)), dy=-Math.cos(rad(b.a)), up=dy<-.3;
      const anchor= dx>.1?'start': dx<-.1?'end':'middle';
      const name=wrapLines(b.n,L===0?16:30,2), sub= L>0? wrapLines(d.text||'What happens here, in your story?',L===2?34:28,L===2?4:3) : [];
      // outward from the node: the name, then the cast row (if any), then what happens; so the row never floats off when the text is hidden
      const nc= L>0? d.cast.length : 0, lh=15, nH=lh*(name.length-1), nTop= up? lp.y-2-nH : dy>.3? lp.y+12 : lp.y+4-nH/2;
      const rowY= nc? (up? nTop-24 : nTop+nH+16) : null, tTop= up? (nc? rowY-15 : nTop-lh)-(sub.length-1)*lh : (nc? rowY+23 : nTop+name.length*lh);
      name.forEach((t,j)=>{ labels+=`<text class="bl${L===0?' dt k-name':''}" data-beat="${b.k}" data-o="${ob}" x="${lp.x.toFixed(1)}" y="${(nTop+j*lh).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`; });
      sub.forEach((t,j)=>{ labels+=`<text class="bsub dt k-text${d.text?'':' empty'}" data-o="${ob}" x="${lp.x.toFixed(1)}" y="${(tTop+j*lh).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`; });
      if(nc){ const span=(nc-1)*21, x0= anchor==="start"? lp.x+9 : anchor==="end"? lp.x-9-span : lp.x-span/2; row={x0, y:rowY}; }
    }
    // who's here: badges coloured by the mask they wear in this beat (a detail)
    if(L>0){ d.cast.forEach((x,j)=>{ const C=ch(x.c); if(!C) return; const q= row? {x:row.x0+j*21, y:row.y} : P(b.a,-30-j*22); if(!onScreen(q)) return;
        top+=`<g class="badge dt k-cast" data-char="${C.id}" data-o="${ob}" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)})"><title>${esc(C.name)} as ${ARCH[x.m].n}</title>${C.kind&&C.kind!=='person'?`<rect x="-9" y="-9" width="18" height="18" rx="4" fill="${ARCH[x.m].col}" stroke="#fff" stroke-width="1.5"/>`:`<circle r="9" fill="${ARCH[x.m].col}" stroke="#fff" stroke-width="1.5"/>`}<text text-anchor="middle" y="3.3">${esc(initials(C.name))}</text></g>`; }); }
    // SCENES: points inside the beat, in order; their titles are details
    if(L===2){ const sc=d.scenes;
      sc.forEach((s,j)=>{ const a=sceneAngle(b,j,sc.length), q=P(a); if(!onScreen(q)) return;
        const isS=sel&&sel.t==='scene'&&sel.id===s.id;
        top+=`<g class="scene ${isS?'sel':''}" data-scene="${s.id}" data-o="c-${s.id}" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)})"><title>${esc(s.title||'untitled scene')}</title><circle r="12" fill="transparent"/><circle class="sd" r="6" stroke="${ACTS[b.act].col}"/></g>`;
        const lp=P(a,-20), lines=wrapLines(s.title||'untitled scene',22,3);
        const ddx=Math.sin(rad(a)), anchor= ddx>.3?'end': ddx<-.3?'start':'middle';
        const idy=Math.cos(rad(a)), sh=14*(lines.length-1), sy= idy<-.3? lp.y-sh-2 : idy>.3? lp.y+10 : lp.y+4-sh/2;   // grow away from the ring
        boxes.push(boxAt(lp.x,anchor,Math.max(...lines.map(t=>t.length*6.5)),sy-11,sy+sh+4));
        lines.forEach((t,m)=>labels+=`<text class="sl dt k-scn" data-o="c-${s.id} ${ob}" x="${lp.x.toFixed(1)}" y="${(sy+m*14).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`); }); }
  }
  // SUBPLOTS: inner rings, drawn like the main thread. Each beat is a band (its stretch of time), labelled with the role it plays in its own journey
  // up close, subplot scene titles sit inside their rings: register them first so subplot labels step around them too
  if(L===2&&subsVisible()) story.subs.forEach((sp,j)=>{ const off=-subOff(j); for(const x of sp.beats){ const sc=x.scenes; sc.forEach((s,i)=>{ const a=sceneAngle(spanOf(x),i,sc.length), lp=P(a,off-18), lines=wrapLines(s.title||'untitled scene',22,2), ddx=Math.sin(rad(a)), anchor= ddx>.3?'end': ddx<-.3?'start':'middle', idy=Math.cos(rad(a)), sh=14*(lines.length-1), sy= idy<-.3? lp.y-sh-2 : idy>.3? lp.y+10 : lp.y+4-sh/2; boxes.push(boxAt(lp.x,anchor,Math.max(...lines.map(t=>t.length*6.5)),sy-11,sy+sh+4)); }); } });
  if(subsVisible()) story.subs.forEach((sp,j)=>{ const off=-subOff(j), rr=rR+off, col=sp.col, ou='u-'+sp.id; if(rr<50) return;
    const isSub=sel&&sel.t==='sub'&&sel.id===sp.id, bs=sp.beats, sw=subW(), gapPx=R*k*.09;
    mid+=`<circle class="subring ${isSub?'sel':''}" data-o="${ou}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${rr.toFixed(1)}" stroke="${col}"/>`;
    mid+=`<circle class="subhit" data-sub="${sp.id}" data-o="${ou}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${rr.toFixed(1)}" stroke-width="${Math.min(L===0?22:30, gapPx-2).toFixed(1)}"><title>${esc(sp.name)}</title></circle>`;
    const np=P(0,off), nt=trunc(sp.name,26), nw=nt.length*6.3+18;   // its name, on the ring at the top
    if(onScreen(np)) top+=`<g class="subpill${L===0?' dt k-name':''}" data-sub="${sp.id}" data-o="${[ou,...bs.map(x=>'s-'+x.id)].join(' ')}" transform="translate(${np.x.toFixed(1)},${np.y.toFixed(1)})"><rect x="${(-nw/2).toFixed(1)}" y="-9" width="${nw.toFixed(1)}" height="18" rx="9" fill="${col}"/><text text-anchor="middle" y="3.6">${esc(nt)}</text></g>`;
    // gaps between beats: the subplot is quiet here
    if(L>0) for(let m=0;m<bs.length-1;m++){ const x=bs[m], y=bs[m+1]; if(y.s-x.e>.8) mid+=`<path class="sgap" data-o="${ou}" d="${arc(x.e,y.s,off)}" stroke="${col}"/>`; }
    bs.forEach((x,m)=>{ const tb=BK[x.k], am=midOf(x), isS=sel&&sel.t==='sb'&&sel.id===x.id, ec=echoOf(x), os='s-'+x.id;
      // a soft wedge out to the main ring: the stretch of the main plot this beat runs alongside (a detail)
      back+=`<path class="sspan dt k-sub ${ec?'echo':''}" data-o="${os}" d="${sector(x.s,x.e,rr,rR)}" fill="${col}"/>`;
      mid+=`<path class="sband ${isS?'sel':''}" data-o="${os}" d="${arc(x.s+.35,x.e-.35,off)}" stroke="${col}" stroke-width="${sw}"/>`;
      const tip=`${esc(sp.name)}: ${esc(tb.n)}, during ${esc(duringText(x))}. Drag to move it in time.`;
      mid+=`<path class="sbhit" data-sb="${x.id}" data-o="${os}" d="${arc(x.s,x.e,off)}" stroke-width="${Math.min(sw+14, gapPx-2).toFixed(1)}"><title>${tip}</title></path>`;
      const q=P(am,off);
      if(onScreen(q)){ const r= L===0? Math.max(6,sw/2+1.5) : 9.5;
        top+=`<g class="sbn ${isS?'sel':''}" data-sb="${x.id}" data-o="${os}" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)})"><title>${tip}</title><circle r="${r+4}" fill="transparent"/><circle class="d" r="${r}" fill="${col}"/>${L?`<text text-anchor="middle" y="3.3">${tb.i+1}</text>`:''}</g>`;
        if(L>0){ // its role and (closer in) what happens: toward the centre at mid zoom, toward the main ring up close (scenes take the inside)
          // its label block (role, who's here, what happens), on whichever side of the ring is clear: preferred toward the centre at mid zoom,
          // toward the main ring up close; if that side would run into a scene title (or another label), it takes the other side
          const role=wrapLines(tb.n,22,2), txt=wrapLines(x.text||'What happens here?',28,2), cast=(x.cast||[]).filter(y=>ch(y.c)), nc=cast.length, lh=13, rH=lh*(role.length-1), span=(nc-1)*17;
          const lay=out=>{ const dx=Math.sin(rad(am)), dy=-Math.cos(rad(am)), lp=P(am, out? off+r+9 : off-r-9), ox= out? dx : -dx, oy= out? dy : -dy, anchor= ox>.25?'start': ox<-.25?'end':'middle', up=oy<-.3;
            const rTop= up? lp.y-2-rH : oy>.3? lp.y+12 : lp.y+4-rH/2, rowY= nc? (up? rTop-21 : rTop+rH+14) : 0, tTop= up? (nc? rowY-13 : rTop-lh)-(txt.length-1)*lh : (nc? rowY+20 : rTop+role.length*lh);
            const w=Math.max(...role.map(t=>t.length*6), ...txt.map(t=>t.length*5.6), nc? span+15 : 0), y1= up? tTop-11 : rTop-11, y2= up? rTop+rH+4 : tTop+(txt.length-1)*lh+4;
            return {lp,anchor,rTop,rowY,tTop,box:boxAt(lp.x,anchor,w,y1,y2)}; };
          const pref= L===2, A1=lay(pref), A2=lay(!pref), Lb= !hits(A1.box)? A1 : !hits(A2.box)? A2 : A1; boxes.push(Lb.box);
          const {lp,anchor,rTop,rowY,tTop}=Lb;
          role.forEach((t,i)=>labels+=`<text class="sbl${zoom()<2.3?' dt k-sub':''}" data-o="${os}" x="${lp.x.toFixed(1)}" y="${(rTop+i*lh).toFixed(1)}" text-anchor="${anchor}" fill="${col}">${esc(t)}</text>`);
          txt.forEach((t,i)=>labels+=`<text class="bsub${x.text?'':' empty'} sbt dt k-text" data-o="${os}" x="${lp.x.toFixed(1)}" y="${(tTop+i*lh).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`);
          if(nc){ const x0= anchor==='start'? lp.x+7.5 : anchor==='end'? lp.x-7.5-span : lp.x-span/2;
            cast.forEach((y,i)=>{ const C=ch(y.c), A=ARCH[y.m], bx=x0+i*17;
              top+=`<g class="badge sm dt k-cast" data-char="${C.id}" data-o="${os}" transform="translate(${bx.toFixed(1)},${rowY.toFixed(1)})"><title>${esc(C.name)} as ${A.n}</title>${C.kind&&C.kind!=='person'?`<rect x="-7.5" y="-7.5" width="15" height="15" rx="3.5" fill="${A.col}" stroke="#fff" stroke-width="1.5"/>`:`<circle r="7.5" fill="${A.col}" stroke="#fff" stroke-width="1.5"/>`}<text text-anchor="middle" y="2.8">${esc(initials(C.name))}</text></g>`; }); } } }
      // handles at each end: drag to stretch or shorten
      if(L>0) for(const w of ['s','e']){ if(w==='s'? touches(bs[m-1],x) : touches(x,bs[m+1])) continue;   // a shared edge gets one joint handle instead (below)
        const h=P(x[w],off); if(onScreen(h)) top+=`<circle class="sbend dt k-sub" data-o="${os}" data-sb="${x.id}" data-sbend="${w}" cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="4.5" stroke="${col}"><title>Drag to change when this ${w==='s'?'starts':'ends'}</title></circle>`; }
      // its scenes, along the band
      if(L===2){ const sc=x.scenes;
        sc.forEach((s,i)=>{ const a=sceneAngle(spanOf(x),i,sc.length), q2=P(a,off); if(!onScreen(q2)) return; const isSc=sel&&sel.t==='scene'&&sel.id===s.id;
          top+=`<g class="scene ${isSc?'sel':''}" data-scene="${s.id}" data-o="c-${s.id}" transform="translate(${q2.x.toFixed(1)},${q2.y.toFixed(1)})"><title>${esc(s.title||'untitled scene')}</title><circle r="11" fill="transparent"/><circle class="sd" r="5.5" stroke="${col}"/></g>`;
          const lp=P(a,off-18), lines=wrapLines(s.title||'untitled scene',22,2), ddx=Math.sin(rad(a)), anchor= ddx>.3?'end': ddx<-.3?'start':'middle';
          const idy=Math.cos(rad(a)), sh=14*(lines.length-1), sy= idy<-.3? lp.y-sh-2 : idy>.3? lp.y+10 : lp.y+4-sh/2;
          lines.forEach((t,i)=>labels+=`<text class="sl dt k-scn" data-o="c-${s.id} ${os}" x="${lp.x.toFixed(1)}" y="${(sy+i*14).toFixed(1)}" text-anchor="${anchor}">${esc(t)}</text>`); }); }
    });
    // where two beats touch: one joint handle that moves the shared edge, shortening one as it lengthens the other
    if(L>0) for(let m=0;m<bs.length-1;m++){ const x=bs[m], y=bs[m+1]; if(!touches(x,y)) continue; const hl=sw/2+6, p1=P(x.e,off-hl), p2=P(x.e,off+hl); if(!onScreen(p1)) continue;
      const ln=(cls,extra)=>`<line class="${cls}" x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" ${extra}/>`;
      top+=`<g class="sbjoin dt k-sub" data-o="s-${x.id} s-${y.id}" data-sbjoin="${x.id}|${y.id}"><title>Drag to move where ${esc(BK[x.k].n)} ends and ${esc(BK[y.k].n)} begins</title>${ln('jo',`stroke="${col}"`)}${ln('ji','')}${ln('jh','')}</g>`; }
    // therefore / but between this subplot's beats: at the join, or in the middle of the quiet stretch
    if(L>0) for(let m=0;m<bs.length-1;m++){ const x=bs[m], y=bs[m+1], v=x.next, ga=(x.e+y.s)/2, tight=(y.s-x.e)*rad(1)*rr<90, p=P(ga, tight? off-25 : off); if(!onScreen(p)) continue;
      const label=v||'and then?', w= v==='therefore'?74: v==='but'?36:70;
      top+=`<g class="chip dt k-links ${v==='but'?'but':''} ${v?'':'weak'}" data-o="s-${x.id} s-${y.id}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><title>${esc(BK[x.k].n)} → ${esc(BK[y.k].n)}</title><rect x="${-w/2}" y="-9.5" width="${w}" height="19" rx="9.5"/><text text-anchor="middle" y="3.4">${label.toUpperCase()}</text></g>`; }
  });
  // LINKS: therefore / but between each beat and the next (details: they belong to both beats)
  for(const b of BEATS){ if(b.i===15) continue; const v=beatData(b.k).next, p=P(b.e), o2=`b-${b.k} b-${BEATS[b.i+1].k}`; if(!onScreen(p)) continue;
    if(L===0){ top+=`<circle class="ldot dt k-links" data-o="${o2}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${v==='therefore'?'#1d1d1f':v==='but'?'#b45309':'#fff'}" stroke="${v?'#fff':'#b42318'}" stroke-width="1.5" ${v?'':'stroke-dasharray="2 2"'}><title>${v||'and then?'}: ${esc(b.n)} → ${esc(BEATS[b.i+1].n)}</title></circle>`; continue; }
    const label=v||'and then?', w= v==='therefore'?74: v==='but'?36:70;
    top+=`<g class="chip dt k-links ${v==='but'?'but':''} ${v?'':'weak'}" data-o="${o2}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})"><title>${esc(b.n)} → ${esc(BEATS[b.i+1].n)}</title><rect x="${-w/2}" y="-9.5" width="${w}" height="19" rx="9.5"/><text text-anchor="middle" y="3.4">${label.toUpperCase()}</text></g>`; }
  patch(worldG,back+mid); patch(frontG,hub+labels+top);   // act labels and the hub at the back, so hover text reads over them
  // up close, the beat in the middle of the screen shows its details without a hover
  const aO=[], aT=[]; if(L===2){ const a=angleAt(VW()/2,H/2), cb=BEATS.find(x=>a>=x.s&&a<x.e); if(cb) aO.push('b-'+cb.k); if(cb&&subsVisible()) for(const sp of story.subs) for(const x of sp.beats) if(x.s<cb.e&&x.e>cb.s) aT.push('s-'+x.id); }
  setAuto(aO,aT);
  renderPeek(); updateVis();
}
