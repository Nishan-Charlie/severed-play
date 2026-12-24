/* Endless waves. Five waves make an area: four of hunting parties, then a boss. Every wave is a chamber on a new map,
   reached through a gate (paths.js); all chambers of an area share its region.
   Parties arrive one after another from different directions, so there is always a moment to split them. */
import { rnd, pickOne, TAU } from '../core/core.js';
import { G, P, L, has } from '../core/state.js';
import {
  newWorld,
  makeArena,
  home,
  arena,
  phase,
  setPlace,
  spotNear,
  open,
  biomeIndex,
  REGIONS,
  areaName,
  room,
  roomSpawn,
} from '../world/world.js';
import { mixSeed } from '../world/rooms.js';
import { spawn, TYPES, TRAITS, removeFoe, bossIntro } from '../enemies/enemies.js';
import { banner, fade, foeCard } from '../ui/ui.js';
import { kill, sfx } from '../effects/fx.js';
import { clearLoot, dropChest } from './loot.js';
import { clearSkillsFx } from '../animation/projectiles.js';
import { bossOf } from '../enemies/bosses/pool.js';
import { WILD } from '../world/arenas/index.js';
import { arenaKind } from '../world/arenas.js';
// Banner voice: dry, online, short. [one, many] pairs so the verb agrees. Never the same line twice in a row.
const JOIN = [
  ['{} joins the hunt', '{} join the hunt'],
  ['{} has entered the chat', '{} have entered the chat'],
  ['{} pulled up', '{} pulled up'],
  ['{} is here and unfortunately employed', '{} are here and unfortunately employed'],
  ['{} just spawned in. No tutorial', '{} just spawned in. No tutorial'],
  ['{} did not RSVP and came anyway', '{} did not RSVP and came anyway'],
  ['{} is trending, for the wrong reasons', '{} are trending, for the wrong reasons'],
  ['{} slid into your arena', '{} slid into your arena'],
  ['{} read the room and chose violence', '{} read the room and chose violence'],
  ['{} would like a word. Several', '{} would like a word. Several'],
  ['Please welcome {}. Do not welcome them', 'Please welcome {}. Do not welcome them'],
];
const COMING = [
  (n) => `${n} are coming for you`,
  (n) => `${n} want a word`,
  (n) => `${n} are on their way. They did not bring snacks`,
  (n) => `${n} loading... 99%`,
  (n) => `${n} saw you were online`,
  (n) => `${n} have notifications on`,
  (n) => `${n} are fashionably hostile`,
  (n) => `Your ${n} guests have arrived`,
];
let jl = -1,
  cl = -1;
const fresher = (n, k) => {
  let i;
  do i = Math.floor(Math.random() * n) % n;
  while (i === k && n > 1);
  return i;
};
export const joinLine = (names, many) => {
  jl = fresher(JOIN.length, jl);
  return JOIN[jl][many ? 1 : 0].replace('{}', names);
};
const comingLine = (n) => {
  cl = fresher(COMING.length, cl);
  return COMING[cl](n);
};
export const loopOf = (r) => Math.floor((r - 1) / 5);
/* ── difficulty dials ── */
export const DIAL = {
  budget: (r) => Math.min(140, (9 + r * 4.2 + r * r * 0.16) * [0.72, 1, 1.3][G.diff ?? 1]), // how much enemy cost a wave may use
  count: (r) => Math.round(Math.min(14, 3 + r * 0.8) * [0.8, 1, 1.25][G.diff ?? 1]), // most enemies in a whole wave: few, each one a duel
  alive: (r) =>
    Math.max(
      4,
      Math.min(8, 4 + (r >= 3) + (r >= 6) + (r >= 9) + (r >= 13) + [-1, 0, 1][G.diff ?? 1]),
    ), // most enemies on the field at once, 4 to 8 (swarmers and kamikazes count half, see load)
  attackers: (r) => 2 + (r >= 3) + (r >= 6) + (r >= 10) + (r >= 15) + (G.diff === 2 ? 1 : 0), // melee enemies allowed to attack together
  party: (r) => Math.max(3.4, 6.2 - r * 0.16), // seconds between parties
  elite: (r) => (r < 3 ? 0 : Math.min(0.42, 0.06 + r * 0.022)),
  window: (r) => Math.min(90, 30 + Math.floor((r - 1) / 5) * 15),
}; // seconds a wave keeps sending parties: 30 in the first area, +15 per area, never past 90. Kill fast and more come, so more XP
export const HALF = new Set(['bat', 'gourd']),
  load = () => L.enemies.reduce((s, e) => s + (e.decoy ? 0 : HALF.has(e.type) ? 0.5 : 1), 0),
  wt = (k) => (HALF.has(k) ? 0.5 : 1);
export function clearField() {
  for (const e of L.enemies) removeFoe(e);
  L.enemies.length = 0;
  for (const h of L.haz) h.end();
  L.haz.length = 0;
  L.timers.length = 0;
  clearSkillsFx();
  clearLoot();
}
const put = (x, z) => {
  P.body.setTranslation({ x, y: 0.95, z }, true);
  P.pos.set(x, 0, z);
};
let biome = 0;
let parties = [],
  next = 0,
  from = 0;
export const left = () => L.enemies.length + parties.reduce((s, p) => s + p.length, 0);
export function startWave(r) {
  G.round = r;
  G.onWave?.(r);
  G.clear = 0;
  G.spawnT = 0;
  G.hold = 0;
  G.between = false;
  G.granted = false;
  G.boss = !!G.only || r % 5 === 0;
  G.sub = r === 3;
  G.addT = 14;
  G.tokens = DIAL.attackers(r) + (has('wrath') ? 1 : 0);
  P.sta = P.staM;
  clearField();
  P.hero.onWave?.();
  parties = [];
  const enter = () => {
    if (G.fresh) {
      const a = loopOf(r) % REGIONS(),
        ea = G.exitA;
      if (G.seed == null) G.seed = (Math.random() * 1e9) | 0;
      newWorld(mixSeed(G.seed, r), a, undefined, G.boss || G.sub ? 'arena' : 'chamber', {
        enter: ea == null ? [0, 1] : [-Math.sin(ea), -Math.cos(ea)],
      });
      G.exitA = null;
      put(0, 4);
      const R = room();
      if (R) {
        const e = R.entry;
        put(e.x, e.z);
        P.safe = { x: e.x - e.nx * 3, z: e.z - e.nz * 3 };
        P.yaw = Math.atan2(-e.nx, -e.nz);
        G.walkIn = { x: -e.nx, z: -e.nz, t: 0.55 };
      }
      biome = a;
      for (const s of L.souls) kill(s.m);
      L.souls.length = 0;
    }
    if (G.boss || G.sub) {
      const h = makeArena(P.pos);
      put(h.x, h.z + 8);
    }
    G.fresh = false;
    if (G.boss || G.sub) arena(true);
    phase(
      WILD[arenaKind(G)]?.phase ?? (G.sub ? 5 : G.boss && r < 10 ? 6 : [4, 0, 1, 2, 3][r % 5]),
      r % 5 === 1 || !!G.only,
    );
    G.boss ? boss(r) : G.sub ? sub(r) : hunt(r);
  };
  if (G.boss || G.sub || G.fresh) fade(enter);
  else enter();
}
// who it is comes from enemies/bosses/pool.js; two of them share the hall later on
function boss(r) {
  const { ids: list } = bossOf(G),
    two = list.length > 1;
  if (!two && TYPES[list[0]].intro) {
    const e = spawn(list[0], home.x, home.z - 8);
    e.cd = 3.5;
    bossIntro(e);
    return;
  }
  if (!two) foeCard([TYPES[list[0]]], 5);
  list.forEach((t, i) => {
    const e = spawn(t, home.x + (two ? (i ? 6 : -6) : 0), home.z - 8);
    e.cd = two ? 2 : 3.5;
    if (two) {
      e.hp *= 0.62;
      e.max = e.hp;
    }
  });
  const T = TYPES[list[0]];
  sfx.roar();
  banner(two ? 'Both of them' : T.name, two ? 'They have been talking' : T.say, 3.4);
}
/* Choose what comes, then deal it into parties. A wave brings the kinds it introduces plus at most three familiar ones,
   favouring the most recently learned, so the field never turns into a crowd of everything at once. */
const ROLE = {
  grunt: 'F',
  hound: 'F',
  spear: 'F',
  boar: 'F',
  shield: 'F',
  thistle: 'F',
  stalker: 'F',
  spider: 'F',
  brute: 'F',
  warden: 'F',
  bear: 'F',
  duelist: 'F',
  mudling: 'F',
  noonstalk: 'F',
  knell: 'F',
  cairnling: 'R',
  ragmoth: 'D',
  bomber: 'R',
  caster: 'R',
  archer: 'R',
  hexer: 'R',
  gourd: 'D',
  specter: 'D',
  cinder: 'R',
  jelly: 'D',
  druid: 'R',
  bat: 'D',
  toad: 'D',
};
export const freshAt = (r) => Object.values(TYPES).filter((t) => t.from === r && !t.boss);
export function compose(r) {
  if (G.trial) return Array.from({ length: 4 }, () => G.trial).flat(); // ?foe=<id>: only those
  let b = DIAL.budget(r);
  const here = areaName(),
    mx = (t) => (typeof t.cap === 'function' ? t.cap(r) : t.cap),
    known = Object.entries(TYPES).filter(
      ([, t]) =>
        t.from && t.from <= r && (!t.at || t.at.includes(here) || Math.random() < (t.odds || 0.1)),
    ),
    list = [],
    add = (k) => {
      const g = TYPES[k].group || 1;
      for (let i = 0; i < g; i++) list.push(k);
      b -= TYPES[k].cost * g;
    };
  const fresh = known.filter(([, t]) => t.from === r).map(([k]) => k),
    old = known
      .filter(([, t]) => t.from < r)
      .sort((a, b) => b[1].from - a[1].from)
      .map(([k]) => k),
    cast = [];
  const MIX = [
      ['mixed', () => 1],
      ['swarm', (t) => t.cost <= 1.2 || t.group],
      ['ranged', (t) => t.ranged],
      ['heavy', (t) => t.cost >= 2.2],
      ['hunters', (t) => !t.ranged && t.cost < 2.2],
    ],
    mix = (G.mix = MIX[Math.floor(Math.random() * MIX.length)]);
  const castN = Math.min(old.length, 2 + Math.floor(Math.random() * 3));
  while (cast.length < castN) {
    const k = old[Math.min(old.length - 1, Math.floor(Math.random() ** 1.15 * old.length))];
    if (!cast.includes(k)) cast.push(k);
  } // a random cast from everything learned so far, and a random flavour for the wave: swarm, ranged, heavy, hunters or mixed
  for (const k of fresh) for (let i = 0; i < (TYPES[k].group || TYPES[k].solo ? 1 : 2); i++) add(k);
  // every wave mixes a frontliner, a ranged unit and a disruptor where the place and the kinds learned so far allow
  for (const role of ['F', 'R', 'D']) {
    if (list.some((k) => ROLE[k] === role)) continue;
    const c = known
      .map(([k]) => k)
      .filter(
        (k) =>
          ROLE[k] === role &&
          TYPES[k].cost * (TYPES[k].group || 1) <= b + 0.6 &&
          list.length + (TYPES[k].group || 1) <= DIAL.count(r) + 1,
      );
    if (c.length)
      add(
        c.sort((a, b) => TYPES[b].from - TYPES[a].from)[
          Math.floor(Math.random() ** 1.5 * c.length)
        ],
      );
  }
  const pool = [
      ...fresh,
      ...cast,
      ...cast.filter((k) => mix[1](TYPES[k])),
      ...cast.filter((k) => mix[1](TYPES[k])),
    ],
    count = (k) => list.filter((n) => n === k).length;
  let guard = 0;
  while (b > 0.6 && list.length < DIAL.count(r) && guard++ < 400) {
    const k = fresh.length && Math.random() < 0.15 ? pickOne(fresh) : pickOne(pool),
      t = TYPES[k],
      c = t.cost * (t.group || 1);
    if (c > b + 0.6 || list.length + (t.group || 1) > DIAL.count(r) + 1) continue;
    if (t.ranged && list.filter((n) => TYPES[n].ranged).length >= 2 + list.length * 0.3) continue;
    if ((k === 'warden' || k === 'bear') && count(k) >= 1 + (r > 16) + (r > 21)) continue;
    if (k === 'hexer' && count(k) >= 1 + (r > 16)) continue;
    if (k === 'duelist' && count(k) >= 1 + (r > 16) + (r > 21)) continue;
    if (t.cap && count(k) >= mx(t)) continue;
    if (count(k) >= (t.group ? t.group * (r > 14 ? 2 : 1) : 3)) continue;
    add(k);
  }
  return list;
}
function enlist(r) {
  const list = compose(r)
      .sort(() => Math.random() - 0.5)
      .sort(
        (a, b) =>
          'FRD'.indexOf(ROLE[a]) - 'FRD'.indexOf(ROLE[b]) ||
          (TYPES[b].from === r) - (TYPES[a].from === r),
      ),
    size = Math.min(5, 2 + Math.floor(r / 4)),
    n = Math.max(1, Math.ceil(list.length / size));
  parties.length = 0;
  for (let i = 0; i < n; i++) parties.push([]);
  list.forEach((k, i) => parties[i % n].push(k)); // each party is dealt a mix of frontliners, ranged and disruptors
  if (parties.length > 1 && parties.at(-1).length < 2) parties.at(-2).push(...parties.pop());
}
// wave 3 of the first area is Reactor Rex alone in an arena (G.sub): his intro, then the fight
function sub(r) {
  const e = spawn('rex', home.x, home.z - 7);
  e.cd = 3.5;
  bossIntro(e);
}
function hunt(r) {
  const fresh = freshAt(r)
    .concat(r === 4 ? freshAt(3) : [])
    .filter((t) => !t.at);
  enlist(r);
  if (r <= 1) G.met = new Set();
  for (const k of new Set(parties.flat()))
    if (TYPES[k].at && !(G.met || (G.met = new Set())).has(k)) {
      G.met.add(k);
      fresh.push(TYPES[k]);
    } // place-bound kinds (slime, wraith) get their card the first time they are dealt in
  G.spawnT = DIAL.window(r);
  next = 0.4;
  from = rnd(TAU);
  G.chestT = r % 5 === 1 && r === 1 ? 14 : rnd(7, 16);
  G.chestOn = r === 1 || Math.random() < 0.85;
  // new kinds come first, after a card that says how to beat them; the hunt waits until it is read
  if (fresh.length) foeCard(fresh, 7);
  const first = r % 5 === 1;
  banner(
    first ? setPlace(P.pos).name : `Wave ${r}`,
    first && !fresh.length
      ? `Area ${loopOf(r) + 1}`
      : fresh.length
        ? joinLine(fresh.map((t) => t.name).join(' and '), fresh.length > 1)
        : comingLine(left()),
    fresh.length ? 3.4 : 2.6,
  );
}
// Parties appear just out of sight. If the player is running, most of them appear ahead.
function gate() {
  const q = room() && roomSpawn(P.pos, 11);
  if (q) return q;
  const v = Math.hypot(P.vx, P.vz),
    ahead = v > 3 && Math.random() < 0.6;
  return spotNear(P.pos, 17, 24, ahead ? Math.atan2(P.vx, P.vz) : from, 0.7, 9);
} // a random doorway or wall block of the chamber for each party (never the last two used); elsewhere just out of sight, near the edge
// left far behind: come back in from the front, so nobody can simply be outrun
export function regroup(e) {
  const g =
    (room() && roomSpawn(P.pos, 12)) ||
    spotNear(P.pos, 18, 25, Math.hypot(P.vx, P.vz) > 2 ? Math.atan2(P.vx, P.vz) : null, 0.9, 9);
  e.body.setTranslation({ x: g.x, y: e.off + 0.05, z: g.z }, true);
  e.st = 'idle';
  e.turn = false;
}
function arrive() {
  const p = parties[0],
    now = [];
  let room = DIAL.alive(G.round) - load();
  for (const k of p) {
    if (room < wt(k) - 1e-6) break;
    now.push(k);
    room -= wt(k);
  }
  if (now.length < Math.min(2, p.length)) return false;
  p.splice(0, now.length);
  const g = gate();
  if (!p.length) parties.shift();
  from += TAU * rnd(0.28, 0.72);
  now.forEach((k, i) => {
    let x = g.x,
      z = g.z;
    for (let q = 0; q < 12; q++) {
      const a = rnd(TAU),
        d = rnd(0.6, 2.8),
        u = g.x + Math.sin(a) * d,
        v = g.z + Math.cos(a) * d;
      if (open(u, v)) {
        x = u;
        z = v;
        break;
      }
    }
    const T = TYPES[k],
      elite =
        !TYPES[k].group &&
        !['warden', 'bear', 'gourd', 'slime', 'wraith'].includes(k) &&
        Math.random() < DIAL.elite(G.round)
          ? pickOne(Object.keys(TRAITS))
          : null;
    spawn(k, x, z, { elite, yaw: Math.atan2(P.pos.x - x, P.pos.z - z) });
  });
  return true;
}
export function stepWaves(dt) {
  const b = biomeIndex(P.pos.x, P.pos.z);
  if (b !== biome) {
    biome = b;
    const n = setPlace(P.pos).name;
    if (!G.boss) banner(n, '', 2.2);
  }
  if (G.boss || G.sub) {
    if (!L.enemies.length) G.clear += dt;
    else if (
      G.round >= 10 &&
      !WILD[bossOf(G).arena] &&
      (G.addT = (G.addT ?? 14) - dt) <= 0 &&
      L.enemies.length < 4
    ) {
      G.addT = 16;
      from = rnd(TAU);
      for (let i = 0; i < 2 + (G.round >= 20); i++) {
        const q = spotNear(home, 3, 10);
        spawn(pickOne(['thistle', 'grunt', 'hound', 'bat', 'bat']), q.x, q.z);
      }
    }
    return;
  }
  if (G.hold <= 0 && G.spawnT > 0) {
    if ((G.spawnT -= dt) <= 0) parties = [];
    else if (!parties.length && L.enemies.length <= 1) enlist(G.round);
  } // the window closes: whoever is still out there is the last of the wave
  if (G.hold > 0) G.hold -= dt;
  else if (parties.length) {
    next -= dt;
    if (next <= 0 || (L.enemies.length <= 1 && next < DIAL.party(G.round) - 1.2))
      next = arrive() ? DIAL.party(G.round) : 0.6;
  }
  if (G.chestOn && (G.chestT -= dt) <= 0 && (parties.length || L.enemies.length > 2)) {
    G.chestOn = false;
    dropChest(Math.max(20, 32 - G.round * 0.4));
  }
  if (!L.enemies.length && !parties.length) G.clear += dt;
  else G.clear = 0;
}
