// What the duel puts on screen: the coin counter, what the threads are doing, the restart key, and the "You fell" screen.
import { P } from '../core/state.js';
import { screen } from '../ui/ui.js';
import { label } from '../ui/gamepad.js';
import { weapons, stats, keeps } from '../ui/build.js';
import { DUEL } from './duelTune.js';

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'css/duel.css';
document.head.append(link);
document.body.classList.add('duel');
const hud = document.createElement('div');
hud.id = 'duelhud';
hud.innerHTML =
  '<div class="dc"><i></i><b id="duelcoins">0</b><small>coins</small></div><p id="duelsay"></p><p id="duelkey"></p>';
document.getElementById('hud').append(hud);
const fell = document.createElement('section');
fell.id = 'duelend';
fell.className = 'screen';
fell.innerHTML =
  '<div class="paper bpaper"><div class="bhead"><div><h2>You fell</h2><p id="duelsum"></p></div><div class="brow"><button class="seal" id="duelretry">Retry</button></div></div><div id="duelbuild"></div></div>';
document.body.append(fell);
const $ = (id) => document.getElementById(id);
export const onRetry = (f) => ($('duelretry').onclick = f);

const was = {};
const put = (id, v) => {
  if (was[id] === v) return;
  was[id] = v;
  $(id).innerHTML = v;
};
export function drawHud(s, alive) {
  if (was.duelcoins !== undefined && s.coins > +was.duelcoins) {
    hud.classList.remove('bump');
    void hud.offsetWidth;
    hud.classList.add('bump');
  }
  put('duelcoins', String(s.coins));
  const held = Math.round(Math.min(DUEL.guardMax, DUEL.guard * alive) * 100);
  put(
    'duelsay',
    s.won === 'sever'
      ? 'Host severed'
      : s.won
        ? 'Host killed without a Sever'
        : alive
          ? `${alive} Follower${alive > 1 ? 's' : ''}: Host posture ${held}% protected`
          : 'No Followers: Host unprotected',
  );
  put('duelkey', `${label('talk')} ${s.won ? 'Fight again' : 'Restart'}`);
}
export function showFell(s, alive) {
  const left = Math.ceil(Math.max(0, (s.host.hp / s.host.max) * 100));
  $('duelsum').textContent =
    `${Math.round(s.t)} seconds in. The Host had ${left}% health and ${alive} Follower${alive === 1 ? '' : 's'} left. You had ${s.coins} coin${s.coins === 1 ? '' : 's'}.`;
  const kept = keeps();
  $('duelbuild').innerHTML =
    `<h3>Your build: ${P.hero.name}</h3>${weapons()}<h3>Stats</h3><div class="sgrid">${stats()}</div>` +
    (kept.includes('class="none"')
      ? ''
      : `<h3>Keepsakes and charms</h3><div class="kl">${kept}</div>`);
  screen('duelend');
}
