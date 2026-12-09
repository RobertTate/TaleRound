import { toast } from './helpers';
import { scheduleSave } from './library';
import { all, fixSel } from './selection';
import { ACTS, BEATS } from './template';
import type { BeatData, Story } from './types';

/* ================= the open story, in memory ================= */
export let _id=Date.now(); export const nid=()=>'x'+(_id++).toString(36);
export function blank():Story{ const beats:Record<string,BeatData>={}; BEATS.forEach(b=>beats[b.k]={text:'',notes:'',next:'',scenes:[],cast:[]});
  return {title:'Untitled journey', acts:ACTS.map(()=>({head:'',notes:''})), beats, chars:[], subs:[]}; }
export let story:Story;   // set by the library once it has opened one
export function setStory(s:Story){ story=s; }
// every change calls this; the library writes it to storage a moment later
export function save(){ scheduleSave(); }
export const undoStack:string[]=[];
export function snap(){ undoStack.push(JSON.stringify(story)); if(undoStack.length>80) undoStack.shift(); }
export function undo(){ if(!undoStack.length){ toast('Nothing to undo',false); return; } story=JSON.parse(undoStack.pop()!); fixSel(); save(); all(); }
