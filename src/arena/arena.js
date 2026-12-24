// The enemy tester (?arena): choose enemies, fight them alone or as a gang, and note what felt fair.
// main.js drives it through the same calls as the duel (start, restart, step, fell, state), and G.duel is on, so the
// save, charms and the wave code stay out of it. Screens and saved feedback: arenaHud.js.
import { G, P, L } from '../core/state.js';
import { TAU, dist, gfx } from '../core/core.js';
import { bus } from '../core/events.js';
import { home, open } from '../world/world.js';
import { spawn, TYPES } from '../enemies/enemies.js';
import { DIAL } from '../run/waves.js';
import { sfx } from '../effects/fx.js';
import { resetHud, screen } from '../ui/ui.js';
import { enterChamber, resetFight } from '../duel/chamber.js';
import { attacksOf, answerOf, nameOf } from './attackInfo.js';
import * as UI from './arenaHud.js';

const FLASKS = 3,
  GAP = 0.8, // seconds between one attacker finishing and the next starting
  REST = 1.4, // the same after a parry, so a parry earns time to hit back
  STAY = 7, // metres the others keep in a gang
  BACK = 1.5; // practice: seconds before beaten enemies return
const ATTACKING = ['wind', 'charge', 'dive', 'xact', 'act'];

// what the picker chose
export const pick = { gang: false, kinds: ['grunt'], size: 4, rule: 1, only: '', practice: false };
let s = null; // this fight
export const state = () => s;
const live = () => L.enemies.filter((e) => !e.dead);

function sendIn() {
  const n = pick.gang ? pick.size : 1;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i - (n - 1) / 2) * Math.min(0.5, TAU / n),
      x = home.x + Math.sin(a) * 4,
      z = home.z - 1 + Math.cos(a) * 4,
      ok = open(x, z),
      e = spawn(pick.kinds[i % pick.kinds.length], ok ? x : home.x, ok ? z : home.z - 4);
    if (pick.gang) e.stay = STAY;
    if (!pick.gang && attacksOf(e.type).includes(pick.only)) e.atk0 = [pick.only];
  }
}
export function restart() {
  resetFight(FLASKS);
  document.body.classList.add('arenafight');
  G.tokens = pick.rule || DIAL.attackers(5);
  s = {
    t: 0,
    on: [],
    gap: 0,
    log: {},
    last: null,
    hits: 0,
    falls: 0,
    down: 0,
    over: null,
    backT: 0,
  };
  sendIn();
  resetHud();
  screen('');
  UI.drawFight(s, null);
}
export function start() {
  enterChamber();
  G.duel.onHurt = onHurt;
  resetFight(FLASKS);
  // these have materials of their own: draw them once now, so nothing compiles in the middle of a fight
  for (const k of ['slime', 'wraith', 'gourd']) spawn(k, home.x, home.z + 3);
  gfx.render();
  UI.wire({ pick, fight: restart, menu, finish: () => finish('stopped') });
  menu();
}
export function menu() {
  resetFight(FLASKS);
  s = null;
  G.mode = 'end';
  document.body.classList.remove('arenafight');
  UI.showPicker();
}

/* ── keeping count ── */
function row(e, an = e.an) {
  return (s.log[`${e.type}:${an}`] ??= {
    foe: TYPES[e.type]?.name || e.name,
    an,
    name: nameOf(an),
    answer: answerOf(an),
    seen: 0,
    parried: 0,
    rolled: 0,
    hit: 0,
    dmg: 0,
  });
}
function onHurt(n, e) {
  if (!s || s.over) return;
  s.hits++;
  if (e?.type) {
    const r = row(e);
    r.hit++;
    r.dmg += n;
    s.last = { foe: r.foe, name: r.name, answer: r.answer, n, t: s.t };
  }
  if (pick.practice && n >= P.hp) {
    s.falls++;
    P.hp = P.max; // practice: the hero never dies
  }
}
bus.on('parry', (e) => {
  if (!s || !e?.type || s.over) return;
  row(e).parried++;
  s.gap = Math.max(s.gap, REST);
});
bus.on('perfect', (e) => {
  if (s && e?.type && !s.over) row(e).rolled++;
});
function watch(l) {
  for (const e of l) {
    const key = ATTACKING.includes(e.st) ? (e.st === 'dive' ? 'swoop' : e.an) : null;
    if (e.st === 'dive') e.an = 'swoop';
    if (key && (key !== e._key || (e.st === 'wind' && e.t < e._keyT))) row(e, key).seen++;
    e._key = key;
    e._keyT = e.t;
  }
}

/* ── whose turn it is: at most pick.rule enemies attack, the rest wait outside ── */
function takeTurns(dt, l) {
  s.gap -= dt;
  s.on = s.on.filter((o) => {
    const e = o.e;
    if (e.dead) return false;
    o.t += dt;
    if (ATTACKING.includes(e.st)) o.did = true;
    const over =
      ['stun', 'winded'].includes(e.st) || (e.st === 'idle' && (o.did ? !e.turn : o.t > 6));
    if (over) s.gap = Math.max(s.gap, GAP);
    return !over;
  });
  const on = new Set(s.on.map((o) => o.e));
  if (
    s.on.length < pick.rule &&
    s.gap <= 0 &&
    !l.some((e) => !on.has(e) && ATTACKING.includes(e.st))
  ) {
    const e = l
      .filter((e) => !on.has(e) && e.st === 'idle')
      .sort((a, b) => dist(a.pos, P.pos) - a.wait * 2.5 - (dist(b.pos, P.pos) - b.wait * 2.5))[0];
    if (e) {
      s.on.push({ e, t: 0, did: false });
      on.add(e);
      e.wait = 0;
      s.gap = GAP;
    }
  }
  for (const e of l) {
    e.noTurn = !on.has(e);
    if (e.noTurn && e.st === 'idle') e.turn = false;
  }
}

export function step(dt) {
  if (!s) return;
  const l = live();
  s.t += s.over ? 0 : dt;
  watch(l);
  if (pick.gang && pick.rule) takeTurns(dt, l);
  if (P.st === 'dead') G.end = Math.min(G.end, 1.4);
  else if (!l.length) {
    s.backT += dt;
    if (pick.practice) {
      if (s.backT > BACK) {
        s.backT = 0;
        s.down++;
        sendIn();
      }
    } else if (s.backT > 1.2) return finish('won');
  } else s.backT = 0;
  // the warning nearest to landing is the one to read
  const next = l
    .filter((e) => e.st === 'wind' || e.st === 'dive')
    .sort((a, b) => b.t / (b.atk?.wind || 1) - a.t / (a.atk?.wind || 1))[0];
  UI.drawFight(s, next ? row(next) : null);
}
function finish(how) {
  if (!s || s.over) return;
  s.over = how;
  G.mode = 'end';
  document.body.classList.remove('arenafight');
  UI.showResult(s, pick);
}
export function fell() {
  sfx.lose();
  finish('fell');
}
// "Leave" on the pause screen, and B: straight to the feedback
export const quit = () => finish('stopped');
