import { toast } from './helpers';
import { sample } from './sample';
import { all, fixSel } from './selection';
import { ACTS, BEATS } from './template';
import type { Story } from './types';

/* ================= story data ================= */
export const KEY='taleround.story.v1';
export let _id=Date.now(); export const nid=()=>'x'+(_id++).toString(36);
export function blank():Story{ const beats={}; BEATS.forEach(b=>beats[b.k]={text:'',notes:'',next:'',scenes:[],cast:[]});
  return {title:'Untitled journey', acts:ACTS.map(()=>({head:'',notes:''})), beats, chars:[], subs:[]}; }
// older saves placed subplot beats at a single angle: give them a stretch of time and a scene list
export function normSubs(st){ if(!st.subs) st.subs=[]; for(const sp of st.subs) for(const x of sp.beats){ if(x.s==null){ x.s=Math.max(0,(x.a||0)-8); x.e=Math.min(360,(x.a||0)+8); delete x.a; } if(!x.scenes) x.scenes=[]; if(!x.cast) x.cast=[]; } return st; }
export let story:Story; try{ story=JSON.parse(localStorage.getItem(KEY)); }catch(e){}
if(!story||!story.beats) story=sample();
normSubs(story);
export function save(){ try{ localStorage.setItem(KEY,JSON.stringify(story)); }catch(e){} }
export const undoStack=[];
export function snap(){ undoStack.push(JSON.stringify(story)); if(undoStack.length>80) undoStack.shift(); }
export function undo(){ if(!undoStack.length){ toast('Nothing to undo',false); return; } story=normSubs(JSON.parse(undoStack.pop())); fixSel(); save(); all(); }
export function setStory(s){ story=s; }
