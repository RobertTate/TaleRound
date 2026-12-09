import type { Arch, TplBeat } from './types';

/* ================= the template: fixed acts, beats and archetypes ================= */
export const ACTS=[
  {n:'Act 1',name:'The Call',col:'#2f9e44',guide:'The hero is pulled out of the known world.'},
  {n:'Act 2',name:'The Ordeal',col:'#c92a2a',guide:'In the unknown, the old self is tested to breaking.'},
  {n:'Act 3',name:'Transformation',col:'#d29200',guide:'Changed, the hero has to carry what they won back home.'},
  {n:'Act 4',name:'Culmination',col:'#3b5bdb',guide:'Back in the known world, the new self finds its place.'},
];
// Four beats to an act, evenly spaced; each beat's angle (clockwise from the top) is set from its position below.
// Beat text adapted from the author's LegendKeeper template (written for a D&D party; reframed here for a story's hero).
// g = one line; l = the fuller guidance; mir = the beat it mirrors on the other side of the circle.
export const BEATS=([
  {k:'call',     n:'Call to Adventure',        act:0, m:['herald'], mir:'equilibrium',
   g:'We meet the hero as they are before the adventure. Then something points them toward it.',
   l:['Introduce the hero (or heroes) as they are before the adventure, whatever that looks like for them. If there is more than one, this is where they are somehow brought together.','Shortly after, something directs them toward the adventure.']},
  {k:'refusal',  n:'Refusal of the Call',      act:0, m:['guardian'],
   g:'The hero hesitates: duty, fear, insecurity, a sense of not being enough.',
   l:['Often, when the call comes, the hero first refuses it. Duty or obligation, fear, insecurity, a sense of inadequacy: anything that holds them in their current life.','The way in is whatever ties them to the known world. Put those people, places and things in front of them.','The reluctance doesn\'t have to be fully overcome. A reluctant hero is often more interesting than one who is all-in.']},
  {k:'aid',      n:'Supernatural Aid',         act:0, m:['mentor'], mir:'friends',
   g:'A new force (a mentor, an object, something within) inspires the hero to answer the call.',
   l:['Whether from a mentor, an object, or somehow from within, the hero is inspired by a new force, and as a result chooses to answer the call.','If positive reasons aren\'t enough, negative ones work too: the hero can be pushed as well as pulled.']},
  {k:'departure',n:'Departure',                act:0, m:['guardian'], mir:'arrival',
   g:'The hero crosses into a dangerous realm where the rules are unknown.',
   l:['The hero finally crosses into the field of adventure, leaving the known limits of their world, and ventures into a dangerous realm where the rules are unknown.']},
  {k:'trials',   n:'Trials & Revelations',     act:1, m:['ally','trickster'],
   g:'A series of tests, often in threes. New alliances, secret knowledge, growing power.',
   l:['Once the hero reaches the unknown, a series of tests follows, often in threes. Eventually they overcome them and move on.','Along the way they learn much more about this new world and the people in it. Alliances form, secret knowledge is discovered, power is gained.']},
  {k:'hope',     n:'Last Minute Hope',         act:1, m:['mentor'],
   g:'Until now it felt like a suicide mission. Something new gives the hero a real chance.',
   l:['Having proved themselves, the hero has a “meeting with the goddess”. Until now the task has felt like a suicide mission, with little chance of success or survival. This beat brings new hope: something that makes them believe they can overcome the odds.','It could be an ancient, powerful artifact, a secret about the enemy\'s weakness: anything that gives a glimpse of hope they didn\'t have before.','Getting it can come with its own trials, even more daunting than the ones before.']},
  {k:'demons',   n:'Overcoming Inner Demons',  act:1, m:['shadow'],
   g:'The approach to the ordeal turns inward: a final temptation to abandon the quest.',
   l:['The final approach to the defining ordeal sends the hero inward. This is the final temptation to abandon hope, and abandon the quest.','If they overcome it, they have grown immensely, past their personal fears and weaknesses.']},
  {k:'ordeal',   n:'The Defining Ordeal',      act:1, m:['shadow'],
   g:'The climax of danger. It may demand the ultimate sacrifice.',
   l:['This is it: the climax of danger, the ultimate challenge of the story, which may also require the ultimate sacrifice.','Overcoming it stops the primary threat of the story, but it doesn\'t necessarily fix the problems that threat caused.']},
  {k:'change',   n:'Change & Reward',          act:2, m:[],
   g:'The ordeal has changed the hero. They face who they became, and win the reward.',
   l:['Passing through the ordeal changes the hero, for better or worse. They have to come to grips with who they have become, or who they had to become to get this far.','A great reward is won by overcoming the ordeal, likely the very thing needed to undo the damage the threat caused. The damage may not be completely fixable, as the hero may also learn.','This is a chance to reward the hero for the choices they\'ve made so far. Consequences may be best saved for later beats.']},
  {k:'choice',   n:'A Hard Choice',            act:2, m:['shapeshifter'],
   g:'With the threat gone, what has to be done now, even if it means giving up something tempting?',
   l:['Look back at the call to adventure: what needs to be done now the threat has passed? Does the hero need to return home to set things right? Will they, even if it means giving up something more enticing?','An event shortly after the ordeal can point to the need for this choice.']},
  {k:'return',   n:'An Urgent Return',         act:2, m:['shadow'],
   g:'The threat is beaten, but its consequences aren\'t. The hero races home to set things right.',
   l:['The primary threat may be dealt with, but there can still be consequences that need addressing, urgently. The hero may have to race back to the known world, hoping their reward can set things right.']},
  {k:'friends',  n:'Unexpected Old Friends',   act:2, m:['ally'], mir:'aid',
   g:'Sometimes the world has to save you. Outside help makes the way back possible.',
   l:['Sometimes the world needs to save you. Crossing back from the unknown into the known is an ordeal the hero may not manage alone. Just as they had supernatural aid when they set out, they may need outside help to return.','A chance for nostalgia: a first glimpse of how the known world, and the people in it, have changed while the hero was away.']},
  {k:'arrival',  n:'Arrival',                  act:3, m:['guardian'], mir:'departure',
   g:'The hero crosses back into the known world, a challenge in itself.',
   l:['Crossing the threshold back into the known world. That presents a challenge in and of itself.']},
  {k:'atonement',n:'Atonement',                act:3, m:['mentor'],
   g:'The final act that sets things right and resolves the call: triumphant, tragic, or both.',
   l:['The final act to set things right, resolving the call to adventure one way or another. It may require some form of sacrifice, and the moment may be triumphant, tragic, or both.']},
  {k:'newnormal',n:'Finding the New Normal',   act:3, m:['ally'],
   g:'They did what they set out to do, but they changed. What is their place in the world now?',
   l:['The hero may have done what they set out to do, but they changed in the process. In the aftermath they have to learn their new role in the world, and how they now relate to the people they once knew.']},
  {k:'equilibrium',n:'Equilibrium',            act:3, m:['hero'], mir:'call',
   g:'Old and new selves reconciled; peace between the known and the unknown.',
   l:['The adventure is over and the hero has settled back into the known world. In a story with more adventures to come, a new call can begin here, even if it was foreshadowed earlier. For a single adventure, this is the end.','The hero has reconciled their old and new selves, and there is peace between the known and the unknown.']},
]) as TplBeat[];
BEATS.forEach((b,i)=>{ b.i=i; b.a=11.25+22.5*i; });
BEATS.forEach((b,i)=>{
  const pa= i? BEATS[i-1].a : BEATS[15].a-360, na= i<15? BEATS[i+1].a : BEATS[0].a+360;
  b.s=(pa+b.a)/2; b.e=(b.a+na)/2; });
export const BK=Object.fromEntries(BEATS.map(b=>[b.k,b]));
export const beatsInAct=(i:number)=> BEATS.filter(b=>b.act===i);
export const world=(a:number)=> (a>270||a<90)? 'The Known' : 'The Unknown';
export const self=(a:number)=> a<180? 'The Old Self' : 'The New Self';
// archetype descriptions adapted from the author's template
export const ARCH:Record<string,Arch>={
  hero:        {n:'Hero',              col:'#6741d9', d:'The protagonist, who goes on a journey or quest, faces challenges and obstacles, and ultimately triumphs over adversity.'},
  mentor:      {n:'Mentor',            col:'#1971c2', d:'A wise, experienced figure who guides and trains the hero, offering support, advice and encouragement.'},
  ally:        {n:'Ally',              col:'#2f9e44', d:'Helps the hero on their journey with friendship, support and assistance in overcoming challenges.'},
  herald:      {n:'Herald',            col:'#e8590c', d:'Announces the call to adventure and sets the hero on their journey. May also bring important information or guidance.'},
  trickster:   {n:'Trickster',         col:'#f08c00', d:'Uses wit and humor to disrupt the status quo and challenge authority. A catalyst for change, and for chaos.'},
  shapeshifter:{n:'Shapeshifter',      col:'#0c8599', d:'Unpredictable, with unclear motives and loyalties. Can represent temptation or danger, and make the hero question who they are.'},
  guardian:    {n:'Threshold Guardian',col:'#7d756b', d:'Blocks the hero\'s passage into a new world or phase of the journey. A physical or psychological obstacle to overcome.'},
  shadow:      {n:'Shadow',            col:'#343a40', d:'The darker, more primitive side of the hero. An antagonist, or a negative force the hero must overcome.'},
};
export const KINDS:Record<string,{n:string}>={person:{n:'Character'},force:{n:'Force of nature'},place:{n:'Place'},thing:{n:'Object'},idea:{n:'Idea'}};
export const SUBCOL=['#0c8599','#9c36b5','#e8590c','#5c940d'];   // subplot colours, clear of the four act colours
export const ASK:Record<string,string>={hero:'Whose journey is this?',mentor:'Who gives the hero their gift?',ally:'Who stands with the hero?',herald:'Who, or what, brings the call?',trickster:'Who shakes things up?',shapeshifter:'Whose loyalty is in doubt?',guardian:'Who stands in the doorway?',shadow:'Who, or what, is the dark mirror?'};
