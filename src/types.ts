/* ================= the shapes of things ================= */
// the template (fixed): acts, beats and archetype masks
export interface Act { n:string; name:string; col:string; guide:string }
export interface TplBeat {
  k:string; n:string; act:number;
  m:string[];        // masks this beat often calls for
  mir?:string;       // the beat it mirrors across the circle
  g:string; l:string[];
  i:number; a:number; s:number; e:number;   // set from its position: index, angle, start and end (degrees clockwise from the top)
}
export interface Arch { n:string; col:string; d:string }
// the story (yours): what you write against the template
export interface CastRef { c:string; m:string }   // a character, and the mask they wear here
export interface Scene { id:string; title:string; notes:string }
export interface BeatData { text:string; notes:string; next:string; scenes:Scene[]; cast:CastRef[]; skip?:string[] }
export interface SubBeat extends BeatData { id:string; k:string; s:number; e:number; a?:number }
export interface Subplot { id:string; name:string; lead:string; col:string; notes:string; beats:SubBeat[] }
export interface Char { id:string; name:string; arch:string; notes:string; kind?:string }
export interface Story { title:string; acts:{head:string; notes:string}[]; beats:Record<string,BeatData>; chars:Char[]; subs:Subplot[] }
// what's open or hovered: {t:'act',i} | {t:'beat',k} | {t:'scene',id} | {t:'sb',id} | {t:'sub',id} | {t:'subs'} | {t:'cast'} | {t:'char',id} | {t:'arch',a}
export interface Sel { t:string; k?:string; i?:number; id?:string; a?:string }
