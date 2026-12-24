// The test chamber (?duel): one Host, its Followers on threads, two Orders, protection, Sever and burst, coins, restart.
// GAME_DESIGN.md sections 5, 6 and 18. main.js imports this only with ?duel, and steps it in place of the wave code.
// G.duel is the switch the shared files look at. e.noTurn keeps a foe from attacking on its own (enemies/foeTurns.js).
import { G, P, L, shake } from '../core/state.js';
import { TAU, dist, yawTo } from '../core/core.js';
import { random, rnd } from '../core/random.js';
import { bus } from '../core/events.js';
import { home, open } from '../world/world.js';
import { spawn, begin, stun, removeFoe, chip, ATK } from '../enemies/enemies.js';
import { FOE } from '../enemies/foeData.js';
import { damage } from '../combat/combat.js';
import { puff, sparks, ringFx, sfx } from '../effects/fx.js';
import { banner, num, auraFly, resetHud, screen } from '../ui/ui.js';
import { DUEL } from './duelTune.js';
import {
  drawThreads,
  cutThreads,
  threads,
  dropCoins,
  stepCoins,
  coinsOut,
  clearFx,
} from './duelFx.js';
import { drawHud, showFell, onRetry } from './duelHud.js';
import './duelPanel.js';
import { enterChamber, resetFight } from './chamber.js';

// the wind-up code stretches an attack's warning by these, so ask for the time that comes out right
const wind = () => DUEL.orderWarn / (FOE.wind * Math.max(0.8, 1 - G.round * 0.01));
Object.assign(ATK, {
  // gold: a line charges through you
  duelRush: {
    shape: 'line',
    w: 1.2,
    rec: 0.5,
    sw: 't',
    near: 99,
    kn: 12,
    nolist: 1,
    get len() {
      return DUEL.rushLen;
    },
    get charge() {
      return DUEL.rushTime;
    },
    get dmg() {
      return DUEL.rushDmg;
    },
    get wind() {
      return wind();
    },
  },
  // red: they leap in around your feet and slam
  duelRing: {
    kind: 'leap',
    small: 1,
    rec: 0.6,
    sw: 'v',
    near: 99,
    hgt: 3,
    np: 1,
    nolist: 1,
    get r() {
      return DUEL.ringR;
    },
    get dmg() {
      return DUEL.ringDmg;
    },
    get wind() {
      return wind();
    },
  },
});

let s = null; // this fight
export const state = () => s;
export const followers = () => L.enemies.filter((e) => e.follower && !e.dead);
const held = () => Math.min(DUEL.guardMax, DUEL.guard * followers().length);

/* ── setting up ── */
function addHost(x, z) {
  const h = spawn('duelist', x, z);
  h.hp = h.max = DUEL.hostHp;
  h.pmax = DUEL.hostPost;
  h.host = h.severKills = h._met = true;
  h.postWait = DUEL.recoverWait;
  // both are read at the moment they matter, so a Follower that dies earlier in the same swing already counts
  Object.defineProperty(h, 'pres', { get: () => 1 - held() });
  Object.defineProperty(h, 'postBack', {
    get: () => (h.hp < h.max * DUEL.recoverHalf ? 0 : DUEL.recover),
  });
  Object.defineProperty(h, 'heavyPost', { get: () => DUEL.heavyPost });
  Object.defineProperty(h, 'lightPost', { get: () => DUEL.lightPost });
  h.onDie = hostDown;
  return h;
}
function addFollower(x, z, help) {
  const f = spawn('thistle', x, z);
  f.hp = f.max = DUEL.followerHp;
  f.follower = f.noTurn = f._met = true;
  f.help = help; // called in later: worth nothing
  f.pres = 0; // only a Host has posture
  f.dmgX = 1;
  f.sp = 1;
  f.stay = DUEL.stay; // they wait well outside the duel
  f.onDie = followerDown;
  return f;
}
export function restart() {
  clearFx();
  resetFight(DUEL.flasks);
  s = {
    t: 0,
    host: addHost(home.x, home.z - 4),
    orderT: DUEL.orderEvery,
    order: null,
    last: random() < 0.5 ? 'rush' : 'ring',
    helpT: DUEL.helpWait,
    called: 0,
    won: null,
    burst: null,
    coins: 0,
  };
  for (let i = 0; i < DUEL.followers; i++) {
    const a = (i / DUEL.followers) * TAU;
    addFollower(home.x + Math.sin(a) * 3.6, home.z - 4 + Math.cos(a) * 3.6);
  }
  resetHud();
  screen('');
}
export function start() {
  enterChamber();
  onRetry(restart);
  restart();
}

/* ── Orders ── */
export function order(kind) {
  const n = Math.round(rnd(DUEL.orderMin, Math.max(DUEL.orderMin, DUEL.orderMax))),
    who = followers()
      .filter((e) => ['idle', 'winded'].includes(e.st))
      .sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))
      .slice(0, n);
  if (!who.length) return false;
  s.order = { kind, who, parried: false };
  s.last = kind;
  s.host.noTurn = true;
  s.host.turn = false;
  // a Ring lands together and one roll answers it; a Rush comes one at a time, so each can be parried
  s.order.queue = who.map((e, i) => ({ e, t: kind === 'rush' ? i * DUEL.rushBeat : 0 }));
  sendOrder(0);
  if (kind === 'ring') aimRing();
  num(
    s.host.pos.x,
    3.4,
    s.host.pos.z,
    kind === 'rush' ? 'RUSH!' : 'RING!',
    kind === 'rush' ? '#ffd35a' : '#ff5a3a',
    34,
  );
  sfx.horn();
  return true;
}
function sendOrder(dt) {
  const o = s.order;
  o.queue = o.queue.filter((q) => {
    if (q.e.dead) return false;
    if ((q.t -= dt) > 0) return true;
    q.e.yaw = yawTo(q.e.pos, P.pos);
    q.e.turn = false;
    begin(q.e, o.kind === 'rush' ? 'duelRush' : 'duelRing');
    return false;
  });
}
// the circles sit round your feet, each on the side its Follower comes from
function aimRing() {
  const l = s.order.who
    .filter((e) => e.st === 'wind')
    .sort((a, b) => yawTo(P.pos, a.from) - yawTo(P.pos, b.from));
  if (!l.length) return;
  const base = yawTo(P.pos, l[0].from);
  l.forEach((e, i) => {
    const a = base + (i * TAU) / l.length,
      x = P.pos.x + Math.sin(a) * DUEL.ringOut,
      z = P.pos.z + Math.cos(a) * DUEL.ringOut;
    e.to.set(open(x, z) ? x : P.pos.x, 0, open(x, z) ? z : P.pos.z);
    if (e.tele) {
      e.tele.position.x = e.to.x;
      e.tele.position.z = e.to.z;
    }
  });
}
function stepOrder(dt) {
  sendOrder(dt);
  const o = s.order,
    busy = o.who.filter((e) => !e.dead && ['wind', 'charge', 'act'].includes(e.st));
  if (
    o.kind === 'ring' &&
    busy.some((e) => e.st === 'wind' && e.t < DUEL.orderWarn * DUEL.ringLock)
  )
    aimRing();
  if (busy.length || o.queue.length) return;
  s.order = null;
  s.orderT = DUEL.orderEvery;
  s.host.cd = Math.max(s.host.cd, DUEL.breath); // a moment to breathe before the Host attacks again
  if (!s.quiet) s.host.noTurn = false;
}
bus.on('parry', (e) => {
  const o = s?.order;
  if (!o || o.parried || o.kind !== 'rush' || !o.who.includes(e)) return;
  o.parried = true;
  o.queue = [];
  for (const f of o.who) if (!f.dead) stun(f, DUEL.orderStun);
  const h = s.host;
  if (h.dead) return;
  chip(h, DUEL.orderPost / h.pres); // past all protection
  num(h.pos.x, 3, h.pos.z, 'ORDER BROKEN', '#ffd35a', 28);
});

/* ── deaths, the burst and the pay ── */
function pay(e, coins, xp) {
  s.coins += dropCoins(coins, e.pos.x, e.pos.z);
  G.duel.xp += xp;
  auraFly(e.pos.x, 1.3, e.pos.z, xp);
}
function followerDown(e) {
  if (e.help) return;
  pay(e, e.cut ? DUEL.coinCut : DUEL.coinAlone, DUEL.xpFollower);
}
function hostDown(h) {
  const l = followers();
  s.order = null;
  s.won = h.sevd ? 'sever' : 'kill';
  s.wonT = 0;
  pay(h, DUEL.coinHost, DUEL.xpHost);
  if (h.sevd) {
    if (DUEL.lines)
      cutThreads(
        h,
        l.map((e) => ({ e })),
      );
    for (const e of l) stun(e, 30); // they hang there until their turn
    s.burst = { t: DUEL.burstWait, l: l.sort((a, b) => dist(a.pos, h.pos) - dist(b.pos, h.pos)) };
  } else {
    for (const e of l) {
      stun(e, 0.1); // drops whatever they were doing, warning included
      e.st = 'flee';
      e.t = 0;
    }
    banner('The Host is dead', l.length ? 'No Sever: the Followers flee' : '', 2);
  }
}
export const kill = (e) => damage(e, e.hp + 1, { raw: 1, fatal: 1 });
function stepBurst(dt) {
  const b = s.burst;
  b.t -= dt;
  while (b.t <= 0 && b.l.length) {
    const e = b.l.shift();
    b.t += DUEL.burstGap;
    if (e.dead) continue;
    const { x, z } = e.pos;
    e.cut = true;
    kill(e);
    ringFx(x, z, 2.6, 0xffd35a, 0.35, 2.6);
    sparks(22, x, 1, z, 0xffe9a8, { spd: 13 });
    puff(16, x, 0.9, z, 0xc9b6ff, { spd: 5, up: 3, size: 0.9, power: 0.8 });
    sfx.pop();
    shake(0.18);
  }
  if (!b.l.length) s.burst = null;
}
// a dead Host's Followers run off and are gone (the 'flee' state in foeBrain.js moves them)
function stepFlee() {
  for (const e of followers())
    if (e.st === 'flee' && e.t > 1.3) {
      puff(16, e.pos.x, 0.8, e.pos.z, 0xe8d9b0, { spd: 3, up: 3, size: 0.8, power: 0.5 });
      removeFoe(e);
      L.enemies.splice(L.enemies.indexOf(e), 1);
    }
}
function callHelp(dt) {
  if (s.called >= DUEL.helpTimes || followers().length >= DUEL.helpUnder) {
    s.helpT = DUEL.helpWait;
    return;
  }
  if ((s.helpT -= dt) > 0 || s.order || s.host.st !== 'idle') return;
  s.called++;
  s.helpT = DUEL.helpWait;
  const { x, z } = s.host.pos,
    a = rnd(TAU);
  for (let i = 0; i < DUEL.helpCount; i++) {
    const y = a + (i * TAU) / DUEL.helpCount,
      u = x + Math.sin(y) * 2.4,
      v = z + Math.cos(y) * 2.4;
    addFollower(open(u, v) ? u : x, open(u, v) ? v : z, true);
  }
  num(x, 3.2, z, 'To me!', '#e6dcff', 26);
  sfx.horn();
}

/* ── every frame of play ── */
export function step(dt) {
  s.t += s.won ? 0 : dt;
  const h = s.host;
  h.postWait = DUEL.recoverWait;
  if (!s.won) {
    if (s.order) stepOrder(dt);
    else if (h.st !== 'spawn' && P.st !== 'dead') {
      s.orderT -= dt;
      if (s.orderT <= 0 && followers().length) {
        h.noTurn = true; // it finishes the move it is in, then gives the Order
        if (h.st === 'idle') order(s.last === 'rush' ? 'ring' : 'rush') || (h.noTurn = false);
      }
      callHelp(dt);
    }
  } else s.wonT += dt;
  if (s.burst) stepBurst(dt);
  else if (s.won === 'kill') stepFlee();
  if (P.st === 'dead') G.end = Math.min(G.end, 1.8);
  s.coins += stepCoins(dt, s.won && s.wonT > 0.9);
  const live = followers();
  drawThreads(
    h,
    s.won || !DUEL.lines
      ? []
      : live.map((e) => ({
          e,
          tell:
            s.order?.who.includes(e) && !s.order.parried
              ? s.order.kind === 'rush'
                ? 'gold'
                : 'red'
              : null,
        })),
    G.t,
  );
  drawHud(s, live.length);
}
export function fell() {
  G.mode = 'end';
  sfx.lose();
  showFell(s, followers().length);
}
export { threads, coinsOut, DUEL };
