import { blank, nid } from './store';
import { SUBCOL } from './template';

export function sample(){
  const s=blank(); s.title='The Lord of the Rings';
  const C=(name,arch,notes='',kind?)=>{ const c:any={id:nid(),name,arch,notes}; if(kind) c.kind=kind; s.chars.push(c); return c.id; };
  const frodo=C('Frodo','hero','A quiet hobbit who inherits a burden no one else can carry.'),
    gandalf=C('Gandalf','mentor','The wizard who sets it all in motion, then falls, then returns.'),
    sam=C('Sam','ally','Frodo\'s gardener and the heart of the quest.'),
    aragorn=C('Aragorn','ally','A ranger who is secretly heir to the throne of Gondor.'),
    gollum=C('Gollum','shapeshifter','Once a hobbit. Now torn between Sméagol and the Ring\'s hunger.'),
    boromir=C('Boromir','shapeshifter','A proud captain of Gondor who wants the Ring to save his people.'),
    galadriel=C('Galadriel','mentor','The Lady of Lothlórien.'),
    saruman=C('Saruman','shadow','The wizard who sold himself to the enemy.'),
    sauron=C('Sauron','shadow','The Dark Lord. Never seen, always watching.'),
    ring=C('The One Ring','shadow','It wants to go home to its master, and it works on whoever carries it.','thing'),
    riders=C('The Black Riders','herald','Nine servants of Sauron, hunting the Ring.'),
    shelob=C('Shelob','guardian','An ancient spider guarding the secret pass into Mordor.'),
    caradhras=C('Caradhras','guardian','The mountain that turns the Fellowship back with snow.','force');
  s.acts=[{head:'Frodo is a hobbit who must leave the Shire',notes:''},{head:'Frodo is a Ring-bearer in a world at war',notes:''},{head:'Frodo carries the Ring to the fire',notes:''},{head:'Frodo comes home, but can\'t stay',notes:''}];
  const B=(k,text,next,cast,scenes=[])=>{ Object.assign(s.beats[k],{text,next,cast:cast.map(([c,m])=>({c,m})),scenes:scenes.map(t=>({id:nid(),title:t,notes:''}))}); };
  B('call','Gandalf reveals that Bilbo\'s ring is the One Ring, and Sauron is hunting it','but',[[gandalf,'herald'],[ring,'shadow'],[frodo,'hero']],['Bilbo\'s farewell party','Gandalf throws the ring into the fire, and letters appear']);
  B('refusal','Frodo begs Gandalf to take the Ring; Gandalf refuses','therefore',[[gandalf,'mentor'],[frodo,'hero']],['Frodo wishes the Ring had never come to him']);
  B('aid','Black Riders chase them to Rivendell, where Elrond calls a council','therefore',[[riders,'herald'],[aragorn,'ally']],['Strider at the Prancing Pony','Weathertop: Frodo is stabbed','The Council of Elrond']);
  B('departure','Frodo offers to carry the Ring to Mordor, and the Fellowship sets out','but',[[frodo,'hero'],[sam,'ally']],['"I will take it"','Nine walkers leave Rivendell']);
  B('trials','Caradhras turns them back; in Moria, Gandalf falls to the Balrog','therefore',[[caradhras,'guardian'],[gandalf,'mentor']],['Snow on Caradhras','The doors of Durin','The bridge of Khazad-dûm']);
  B('hope','In Lothlórien, Galadriel shows Frodo the Mirror and gives him a light','but',[[galadriel,'mentor']],['The Mirror of Galadriel','The gifts of the Elves']);
  B('demons','Boromir tries to take the Ring, and the Fellowship breaks apart','therefore',[[boromir,'shapeshifter'],[ring,'shadow'],[frodo,'hero']],['Boromir at Amon Hen','Frodo and Sam leave alone']);
  B('ordeal','Gollum leads them into Shelob\'s lair; Frodo is stung and taken','but',[[shelob,'guardian'],[gollum,'shapeshifter'],[sam,'ally']],['The stairs of Cirith Ungol','Sam fights Shelob','Sam takes the Ring']);
  B('change','Sam rescues Frodo from the tower and gives back the Ring','therefore',[[sam,'ally'],[frodo,'hero']]);
  B('choice','At the Cracks of Doom, Frodo claims the Ring for himself','but',[[ring,'shapeshifter'],[frodo,'hero']],['The long climb up Mount Doom','"The Ring is mine"']);
  B('return','Gollum takes the Ring and falls; Mordor collapses around them','therefore',[[gollum,'shadow'],[sauron,'shadow']],['The eagles come']);
  B('friends','Frodo and Sam wake to find Gandalf alive and their friends safe','therefore',[[gandalf,'ally'],[aragorn,'ally']],['Waking in Ithilien','The field of Cormallen']);
  B('arrival','The hobbits come home to find the Shire taken over by Saruman','therefore',[[saruman,'guardian'],[frodo,'hero']],['The Scouring of the Shire']);
  B('atonement','Frodo spares Saruman and refuses to draw his sword again','therefore',[[frodo,'mentor'],[saruman,'shadow']]);
  B('newnormal','The Shire heals, but Frodo\'s wounds don\'t','therefore',[[sam,'ally']],['Sam plants Galadriel\'s gift','Frodo writes the Red Book']);
  B('equilibrium','Frodo sails into the West and leaves the Shire to Sam','',[[frodo,'hero'],[sam,'hero']],['The Grey Havens','Sam comes home to Rosie']);
  // SUBPLOTS: smaller journeys of their own. Each beat is a stretch of time (start and end angles) against the main plot
  const SP=(name,lead,col,beats)=>s.subs.push({id:nid(),name,lead,col,notes:'',beats:beats.map(([k,s_,e,text,next,scenes=[],cast=[]])=>({id:nid(),k,s:s_,e,text,next:next||'',notes:'',cast:cast.map(([c,m])=>({c,m})),scenes:scenes.map(t=>({id:nid(),title:t,notes:''}))}))});
  SP('Aragorn\'s crown',aragorn,SUBCOL[0],[
    ['call',47,65,'At the Council, Aragorn is revealed as Isildur\'s heir','but',[],[[aragorn,'hero'],[boromir,'guardian'],[gandalf,'mentor']]],
    ['refusal',68,88,'He won\'t claim the throne his ancestor failed','therefore',[],[[aragorn,'hero']]],
    ['ordeal',160,186,'He takes the Paths of the Dead to raise an army','therefore',['The Paths of the Dead','The black ships at Pelargir'],[[aragorn,'hero'],[sauron,'shadow']]],
    ['change',186,201,'He breaks the siege of Minas Tirith','therefore',['The Pelennor Fields'],[[aragorn,'hero'],[gandalf,'mentor']]],
    ['newnormal',250,268,'He is crowned King of Gondor','',[],[[aragorn,'hero'],[gandalf,'mentor'],[frodo,'ally']]]]);
  SP('Gollum\'s fall',gollum,SUBCOL[1],[
    ['call',96,128,'Gollum trails the Fellowship through Moria and down the river','but',[],[[gollum,'hero'],[ring,'herald']]],
    ['demons',137,157,'Sméagol nearly trusts Frodo, then the Ring wins','therefore',['Frodo tames Sméagol','Sméagol argues with Gollum'],[[gollum,'hero'],[frodo,'mentor'],[sam,'guardian']]],
    ['ordeal',204,224,'At Mount Doom he seizes the Ring and falls with it into the fire','',['Gollum attacks on the slopes','The fall'],[[gollum,'hero'],[ring,'shadow'],[frodo,'guardian']]]]);
  return s;
}
