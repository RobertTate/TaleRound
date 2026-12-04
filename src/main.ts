// TaleRound: a circular story outliner built on the 16-beat Hero's Journey
import './style.css';
import { measure, cam, kFit } from './camera';
import { all } from './selection';
// these attach their event listeners when loaded
import './timeline';
import './input-map';
import './input-panel';
import './input-bar';

measure(); Object.assign(cam,{x:0,y:0,k:kFit}); all();
