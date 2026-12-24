// Opening a chest: two gambles, one after the other.
// 1. The climb. The chest lands as a Common one, something inside knocks, and it either breaks out as the next tier or opens.
//    Every knock looks the same whichever is coming.
// 2. The wheel. The chest's tier only sets the odds of what is inside (inside() in weaponRoll.js, shown as the bars): weapons
//    flick past in the light, slower and slower, until one stays. A Legendary chest can still hold a Common weapon.
// The weapons that flick past are drawn with the same odds as the prize, so the wheel never pretends that something was close.
// A press skips ahead, so nobody has to wait.
import { $ } from '../core/core.js';
import { G, P, S, gainAura } from '../core/state.js';
import { sfx, tone, noise } from '../effects/fx.js';
import { TIER, TIER_C, rollTier, inside, rollInside, STATS, AFFIX } from '../player/weapons.js';
import { STATUS } from '../combat/status.js';
import { gicon } from '../icons/gameicons.js';
import { ach } from '../progression/achievements.js';
import { save } from '../progression/progress.js';
import { byId } from '../player/upgrades.js';
import { screen, weaps, gr, kicon } from '../ui/ui.js';
import { label } from '../ui/gamepad.js';
import * as show from './chestShow.js';

const XP = [20, 40, 80, 150, 300],
  LAND = 0.5, // seconds until the chest has fallen and settled
  WAIT = [0.85, 0.95, 1.1, 1.3, 1.5], // how long each tier knocks before it breaks or opens
  KNOCK = [0.12, 0.4, 0.62, 0.79, 0.91], // when, along that wait: faster and faster
  BREAK = 0.34, // the breath after a new tier appears
  RISE = 0.4, // the lid is open; the first weapon is on its way up
  FLICKS = 24, // weapons on the wheel, the last one the prize
  flick = (i) => 0.05 + 0.4 * (i / FLICKS) ** 4, // how long each stays
  NOTE = [262, 330, 392, 523, 659]; // one step up a pentatonic scale for each tier

const box = $('roll');
box.innerHTML = `
  <aside class="cside" id="cleft"></aside>
  <div class="cbox">
    <i class="cflash" id="cflash"></i>
    <header>
      <h2 id="ctier"></h2>
      <div class="cname" id="cname"></div>
    </header>
    <canvas id="chestc"></canvas>
    <ol class="cladder" id="cladder"></ol>
    <footer>
      <button id="cleave" class="cbtn no"></button>
      <button id="ctake" class="cbtn yes"></button>
      <p id="chint"></p>
    </footer>
  </div>
  <aside class="cside" id="cright"></aside>`;

let run = null;
/** what happens with the prize: set by main.js, which owns the weapon screen. */
export const onPrize = { take: null, leave: null };

const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const pct = (v) => (v * 100 >= 10 ? Math.round(v * 100) : +(v * 100).toFixed(1)) + '%';

function sides(w) {
  const bag = Object.keys(S.U).filter((i) => S.U[i] > 0 && byId(i));
  $('cleft').innerHTML =
    `<h3>Your build</h3><h4>Weapons</h4><div class="cw">${weaps()
      .map(
        (x) =>
          `<span class="cs${x.held ? ' held' : ''}" style="--c:${x.own ? '#efe4cc' : TIER_C[x.tier] || '#efe4cc'}" title="${esc(x.name)}">${gicon(x.id)}</span>`,
      )
      .join('')}${P.found ? '' : '<span class="cs none"></span>'}</div>` +
    `<h4>Keepsakes and charms</h4><div class="ck">${
      bag
        .map((i) => {
          const u = byId(i);
          return `<span class="cs" title="${esc(u.name + ': ' + u.text)}">${kicon(u)}${S.U[i] > 1 ? `<em>${S.U[i]}</em>` : ''}</span>`;
        })
        .join('') || '<p>None yet</p>'
    }</div>`;
  $('cright').innerHTML =
    `<h3>Stats</h3><dl><div><dt>Health</dt><dd>${Math.ceil(P.hp)} / ${Math.round(P.max)}</dd></div>${Object.keys(
      STATS,
    )
      .map((k) => {
        const g = w?.grades?.[k];
        return `<div class="${g ? 'grow' : ''}"><dt>${STATS[k][0]}</dt><dd>${P.stats[k] ?? 10}${g ? gr(g) : ''}</dd></div>`;
      })
      .join('')}</dl>${w ? '<p>Lit stats make this weapon hit harder.</p>' : ''}`;
}
function ladder() {
  $('cladder').innerHTML = TIER.map(
    (t, i) => `<li style="--c:${TIER_C[i]}"><u><i></i></u><small></small><b>${t}</b></li>`,
  ).join('');
}
// the odds inside the chest as it stands now
function bars(chest) {
  const o = inside(chest);
  [...$('cladder').children].forEach((li, i) => {
    li.style.setProperty('--v', Math.sqrt(o[i]).toFixed(3));
    li.querySelector('small').textContent = pct(o[i]);
  });
}
function paint(i) {
  box.style.setProperty('--c', TIER_C[i]);
  $('ctier').textContent = TIER[i] + (run.st === 'spin' ? '' : ' chest');
  $('ctier').classList.remove('pop');
  void $('ctier').offsetWidth;
  $('ctier').classList.add('pop');
}
function flash(k) {
  const f = $('cflash');
  f.style.setProperty('--k', k);
  f.classList.remove('go');
  void f.offsetWidth;
  f.classList.add('go');
}

/** Start a chest: pick(tier) makes a weapon of that tier. In tests (window.__manual) done(prize) runs at once, with no show. */
export function roll(pick, done, luck = 0) {
  if (run) return; // one at a time, so a prize is never given twice
  const l = luck + (P.mluck || 0),
    tier = rollTier(l),
    got = rollInside(tier),
    prize = pick(got);
  if (window.__manual && !window.__chestShow) {
    gainAura(XP[tier]);
    ach.note('chest', { tier });
    done(prize);
    return;
  }
  const reel = [];
  for (let i = 1; i < FLICKS; i++) {
    let w = pick(rollInside(tier));
    if (w.id === reel[i - 2]?.id) w = pick(rollInside(tier));
    reel.push(w);
  }
  run = { tier, got, prize, done, reel, i: 0, at: 0, t: 0, knock: 0, st: 'land', last: 0 };
  G.mode = 'roll';
  box.className = 'screen';
  $('cname').innerHTML = '';
  $('chint').innerHTML = `${label('pick1')} or click to hurry it along`;
  sides(null);
  ladder();
  bars(0);
  screen('roll', false);
  if (!show.enter()) {
    // no models: straight to the prize
    run.at = tier;
    bars(tier);
    run.st = 'spin';
    reveal();
    return;
  }
  paint(0);
  sfx.dash();
  if (!window.__manual) {
    run.last = performance.now();
    requestAnimationFrame(frame);
  }
}
function frame(now) {
  if (!run) return;
  const dt = Math.min(0.05, (now - run.last) / 1000);
  run.last = now;
  stepRoll(dt);
  requestAnimationFrame(frame);
}
/** one moment of the show; the clock is the browser's, or a test's */
export function stepRoll(dt) {
  if (!run) return;
  run.t += dt;
  const { st, at, tier } = run;
  if (st === 'land' && run.t > LAND) go('knock');
  else if (st === 'knock') {
    const u = run.t / WAIT[at];
    while (run.knock < KNOCK.length && u > KNOCK[run.knock]) knock(run.knock++);
    if (u >= 1) at < tier ? climb() : open();
  } else if (st === 'breath' && run.t > BREAK) go('knock');
  else if (st === 'open' && run.t > RISE) {
    go('spin');
    run.i = 0;
    pass();
  } else if (st === 'spin' && run.t > flick(run.i)) {
    run.t = 0;
    ++run.i < FLICKS - 1 ? pass() : reveal();
  }
  if (run) show.step(dt);
}
const go = (st) => {
  run.st = st;
  run.t = 0;
  run.knock = 0;
};
function knock(i) {
  const k = (i + 1) / KNOCK.length;
  show.jolt(k * (0.6 + 0.1 * run.at));
  sfx.hit();
  tone(
    0.09,
    NOTE[run.at] * (1 + k * 0.5),
    NOTE[run.at] * (1.05 + k * 0.6),
    0.07 + 0.05 * k,
    'square',
  );
  if (run.at > 1) sfx.beat();
  G.rumble?.(0.12 + 0.2 * k);
}
function climb() {
  const i = ++run.at;
  show.become(i);
  paint(i);
  bars(i);
  flash(0.3 + i * 0.08);
  sfx.break();
  sfx.unlock();
  [1, 1.25, 1.5].forEach((m, j) =>
    tone(0.5 + i * 0.12, NOTE[i] * m, NOTE[i] * m * 1.01, 0.15, 'triangle', j * 0.05),
  );
  noise(0.35, 2500 + i * 900, 700, 0.12, 0.5);
  if (i > 2) sfx.thunder();
  G.rumble?.(0.4 + i * 0.12);
  go('breath');
}
function open() {
  const { tier } = run;
  show.burst();
  flash(0.4 + tier * 0.07);
  sfx.chest();
  sfx.boom(tier > 2 ? 3 : 1);
  G.rumble?.(0.5 + tier * 0.12);
  go('open');
}
// the next weapon flicks into the light: a tick, its colour, its name
function pass() {
  const w = run.reel[run.i],
    k = run.i / FLICKS;
  show.present(w.id, w.tier, false);
  $('cname').innerHTML = `<h3 class="cpass" style="--c:${TIER_C[w.tier]}">${esc(w.name)}</h3>`;
  tone(0.05, 420 + 60 * w.tier + k * 260, 360 + 60 * w.tier + k * 220, 0.09, 'square');
  if (k > 0.7) G.rumble?.(0.1 + 0.2 * (k - 0.7));
}
// what each result sounds like, from a shrug to a fanfare
function cheer(got) {
  if (!got) {
    sfx.slip();
    return;
  }
  for (let j = 0; j <= got + 2; j++) {
    const n = NOTE[j % 5] * (j > 4 ? 4 : 2);
    tone(0.35 + got * 0.14, n, n, 0.14, 'triangle', j * 0.07);
  }
  if (got > 1) sfx.unlock();
  if (got > 2) sfx.win();
  if (got > 3) sfx.thunder();
}
function reveal() {
  const { tier, got, prize: w } = run,
    seen = save.seenWeapons?.[w.id],
    st = w.status && STATUS[w.status[0]],
    af = AFFIX[w.affix],
    xp = gainAura(XP[tier]);
  paint(got);
  run.st = 'show';
  run.t = 0;
  show.present(w.id, got, true);
  flash(0.12 + got * 0.13);
  cheer(got);
  G.rumble?.(0.2 + got * 0.2);
  [...$('cladder').children].forEach((li, k) => li.classList.toggle('now', k === got));
  ach.note('chest', { tier });
  const tag = seen === undefined ? 'New' : got > seen ? 'Best yet' : '';
  $('cname').innerHTML =
    `<h3>${esc(w.name)}${tag ? ` <em>${tag}</em>` : ''}</h3>` +
    `<p>${esc(w.kind)}, damage ×${w.mult.toFixed(2)}` +
    `${st ? `, builds <b style="color:${st.css}">${st.name.toLowerCase()}</b>` : ''}</p>` +
    (af ? `<p><b>${af[0]}</b>: ${esc(af[1])}</p>` : '') +
    `<p class="cx">+${xp} XP</p>`;
  $('chint').textContent = '';
  $('ctake').innerHTML = `Take <span class="kb">${label('pick1')}</span>`;
  $('cleave').innerHTML = `Leave for 25 XP <span class="kb">${label('pick3')}</span>`;
  sides(w);
  box.classList.add('shown', 't' + got);
  G.mode = 'prize'; // a menu now: the pad and the keys move between its two buttons
}
/** a press while it knocks: on to the next break */
export function hurry() {
  if (!run) return;
  if (run.st === 'land') run.t = LAND;
  else if (run.st === 'knock') run.t = WAIT[run.at];
  else if (run.st === 'breath') run.t = BREAK;
  else if (run.st === 'spin') run.i = Math.max(run.i, FLICKS - 5); // the last few always play out
}
/** take the prize, or leave it. Not in the first moment, so a hurried press cannot throw it away */
export function choose(yes) {
  if (!run || run.st !== 'show' || run.t < 0.45) return;
  const w = run.prize;
  run = null;
  show.leave();
  G.mode = 'play';
  screen('');
  yes ? onPrize.take(w) : onPrize.leave(w);
}
box.addEventListener('pointerdown', () => G.mode === 'roll' && hurry());
$('ctake').onclick = () => choose(true);
$('cleave').onclick = () => choose(false);
/** build the stage and its shaders while the title is up */
export const prepareChests = () => show.prepare();
