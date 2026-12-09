// TaleRound: a circular story outliner built on the 16-beat Hero's Journey
import { measure, cam, kFit } from './camera';
import { toast } from './helpers';
import { initLibrary } from './library';
import { all } from './selection';
// these attach their event listeners when loaded
import './timeline';
import './input-map';
import './input-panel';
import './input-bar';
import './input-stories';
import './input-theme';

// the version from package.json (vite.config.ts fills it in), on the TaleRound badge in the top bar
declare const __APP_VERSION__: string;
document.querySelector<HTMLElement>('#bar .ver')!.title = `v${__APP_VERSION__}`;

// the phone-sized-screen notice (style.css decides when it shows): "Continue anyway" hides it until the page is reloaded
document.getElementById('narrowOk')!.onclick = () => document.body.classList.add('narrow-ok');

// open the last story you worked on (or bring over an older save, or start with the sample), then draw
initLibrary()
  .then(() => { measure(); Object.assign(cam, { x: 0, y: 0, k: kFit }); all(); })
  .catch(e => { console.error(e); toast(`TaleRound couldn't open your stories: ${e.message}`, false); });
