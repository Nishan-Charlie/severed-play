// Shared by the Act I bosses: their attacks and lines, registering them in TYPES, intro and outro talk scenes, reading the player, parry stance.
import { dist, yawTo } from '../core/core.js';
import { sparks, ringFx, sfx } from '../effects/fx.js';
import { G, P, shake, hitstop } from '../core/state.js';
import { PLAZA, home } from '../world/world.js';
import { flash } from '../combat/combat.js';
import { num, banner } from '../ui/ui.js';
import { rexFigure, idolFigure } from '../animation/models.js';
import { foeCard } from '../ui/ui.js';
import { ATK, TYPES } from './foeData.js';
import { chip } from './posture.js';
import { rexAnim, rexThink, rexDown } from './rexBoss.js';
import { idolAnim, idolThink, idolDown } from './idolBoss.js';
import { begin, stun, untele } from './foeBrain.js';

/* ───────── Act I bosses: Reactor Rex (the sub-boss) and the Golden Idol (the area boss of the Kingdom of Clout) ─────────
   Both can read you. watch() notes each new action you start (light, heavy, roll, parry, special). Rex answers a beat later with a
   counter-version (you roll, he dashes to where you land; you heavy, he sidesteps; you parry, he holds a parry stance). The same action
   three times in a row is PREDICTABLE and punished; three different ones in a row confuse him (UNREADABLE: a stagger and open posture).
   e.q: moves waiting to start as soon as the boss is idle ({n,w}: name, delay; '@guard' raises the stance). e.rpar: a melee hit into the
   stance is countered (cyan glow). e.evade: hits miss. Phased bosses (T.phases) skip the generic rage at 50% and run their own. */
const ACTS = ['light', 'heavy', 'roll', 'parry', 'special'],
  HP2 = Math.PI / 2;
Object.assign(ATK, {
  rexchat: { kind: 'chat', wind: 0.75, rec: 0.85, dmg: 9, sw: 'c', near: 16, min: 2, x: 'chat' },
  rextake: {
    shape: 'line',
    len: 7.5,
    w: 1.5,
    wind: 0.55,
    rec: 0.9,
    dmg: 17,
    sw: 't',
    near: 7.5,
    min: 1.4,
    charge: 0.24,
  },
  rexcounter: {
    shape: 'line',
    len: 6,
    w: 1.6,
    wind: 0.45,
    rec: 1,
    dmg: 19,
    sw: 't',
    charge: 0.2,
    nolist: 1,
  },
  rexratio: {
    shape: 'circle',
    r: 4.6,
    wind: 1.05,
    rec: 1.25,
    dmg: 22,
    sw: 'v',
    near: 4.4,
    heavy: 1,
    ring: 12,
    np: 1,
    x: 'ratio',
  },
  rexread: {
    shape: 'circle',
    r: 3.2,
    wind: 0.62,
    rec: 1.1,
    dmg: 20,
    sw: 'v',
    np: 1,
    dly: 1,
    heavy: 1,
    ring: 8,
    nolist: 1,
  },
  rexbait: {
    shape: 'arc',
    r: 3.6,
    a: 2.1,
    wind: 0.9,
    rec: 1,
    dmg: 18,
    sw: 'v',
    near: 3.4,
    dly: 1,
    step: 3,
  },
  rexcollab: {
    kind: 'collab',
    wind: 1.1,
    rec: 0.9,
    dmg: 0,
    sw: 'c',
    near: 99,
    x: 'collab',
    nolist: 1,
  },
  rdash: { kind: 'dash', wind: 0.08, rec: 0.12, dmg: 0, sw: 'c', x: 'rdash', nolist: 1 },
  rside: { kind: 'dash', wind: 0.02, rec: 0.18, dmg: 0, sw: 'c', x: 'rside', nolist: 1 },
  icrate: { kind: 'crates', wind: 1, rec: 1, dmg: 16, sw: 'o', near: 30, x: 'crates' },
  islam: {
    shape: 'circle',
    r: 4.4,
    ahead: 3.4,
    wind: 1.25,
    rec: 1.5,
    dmg: 28,
    sw: 'v',
    near: 7.5,
    heavy: 1,
    ring: 15,
    np: 1,
  },
  iswipe: {
    shape: 'arc',
    r: 6.4,
    a: 2.3,
    wind: 0.85,
    rec: 1.05,
    dmg: 20,
    sw: 'h',
    near: 6.6,
    kn: 16,
  },
  ibeam: {
    shape: 'arc',
    r: 17,
    a: 2.8,
    wind: 1.2,
    rec: 1.4,
    dmg: 24,
    sw: 'c',
    near: 19,
    min: 4.5,
    np: 1,
    x: 'beam',
  },
  ileap: {
    kind: 'leap',
    r: 5,
    ring: 16,
    hgt: 7,
    wind: 1.5,
    rec: 1.6,
    dmg: 30,
    sw: 'v',
    near: 22,
    min: 8,
    np: 1,
  },
  isub: {
    shape: 'line',
    len: 8,
    w: 2.8,
    wind: 1,
    rec: 1.2,
    dmg: 6,
    sw: 't',
    near: 8,
    min: 1,
    np: 1,
    x: 'sub',
  },
  ifans: { kind: 'fans', wind: 1, rec: 0.8, dmg: 0, sw: 'c', near: 99, x: 'fans', nolist: 1 },
  iviral: { kind: 'viral', wind: 0.9, rec: 1.3, dmg: 18, sw: 'v', near: 24, np: 1, x: 'viral' },
  icards: {
    kind: 'cards',
    n: 5,
    wind: 0.8,
    rec: 1,
    dmg: 11,
    sw: 'c',
    near: 24,
    min: 3,
    x: 'cards',
  },
  idesp: {
    kind: 'desp',
    wind: 0.7,
    rec: 0.4,
    dmg: 1,
    sw: 'c',
    near: 99,
    np: 1,
    x: 'desp',
    nolist: 1,
  },
});
const REXM = {
    roll: 'rdash',
    heavy: 'rside',
    parry: '@guard',
    special: 'rexchat',
    counter: 'rexcounter',
    follow: 'rextake',
    cd: 1.6,
    read: { roll: 'rexread', heavy: 'rexratio', parry: 'rexbait', special: 'rexchat' },
  },
  IDOLM = {
    heavy: '@guard',
    parry: '@guard',
    counter: 'iswipe',
    cd: 3,
    read: { roll: 'ileap', heavy: 'islam', parry: 'iswipe', special: 'iswipe' },
  };
const heroLine = (PT, text, o = {}) => {
  const h = P.hero || {},
    col =
      typeof h.color === 'number'
        ? '#' + h.color.toString(16).padStart(6, '0')
        : h.color || '#9aa0b8';
  return {
    name: h.name || 'You',
    title: h.title || '',
    color: col,
    portrait: PT.PORTRAIT['h_' + h.id] || PT.hoodFor?.(col) || '',
    side: 'l',
    text,
    ...o,
  };
};
// right-side talk portraits are mirrored by css/tutorial.css so they face the hero; that rule flips any writing in them back, so it reads
const rexL = (PT, text, o = {}) => ({
    name: 'Reactor Rex',
    title: 'Professional Watcher',
    color: '#ff5ec4',
    portrait: PT.PORTRAIT.rex,
    side: 'r',
    text,
    ...o,
  }),
  idolL = (PT, text, o = {}) => ({
    name: 'The Golden Idol',
    title: 'a chorus of every voice it copied',
    color: '#ffc23a',
    portrait: PT.PORTRAIT.idol,
    side: 'r',
    text,
    ...o,
  });
Object.assign(TYPES, {
  rex: {
    name: 'Reactor Rex',
    title: 'Reactor Rex — Professional Watcher',
    card: ['REACTOR REX', 'Professional Watcher'],
    say: 'Reacts first. Thinks never. His chair cost more than your weapon',
    weak: 'He copies you a beat later and punishes anything you do three times in a row. Mix up your moves, parry his gold Hot Take, knock his emotes back at him and break his posture.',
    vuln: 'curse',
    hp: 800,
    spd: 4.4,
    r: 0.95,
    h: 0.9,
    ty: 1,
    hg: 4.55,
    boss: 1,
    phases: 1,
    keep: 6,
    fxc: 0xff5ec4,
    mkf: rexFigure,
    mkAnim: rexAnim,
    mkThink: rexThink,
    mkGuard: guard,
    onDie: rexDown,
    near: ['rexratio', 'rextake', 'rexchat', 'rexbait'],
    far: ['rexchat', 'rextake', 'rexchat'],
    rageNear: [],
    rageFar: [],
    intro: (PT) => [
      rexL(PT, 'Wait, wait, wait. Chat, are you seeing this? A REAL one?', { pace: 0.8 }),
      rexL(
        PT,
        `It's ${P.hero?.name || 'them'}! Chat, emotes, NOW. ${P.hero?.name || 'They'} just walked into my stream!`,
        { pace: 0.8 },
      ),
      heroLine(PT, 'Are you talking to me, or to them?'),
      rexL(PT, "Yes. Okay, first reaction: you look SO easy to read. Let's find out.", {
        pace: 0.9,
      }),
    ],
    outro: (PT) => [
      rexL(PT, "Chat... chat, don't clip that. Please don't clip that.", { pace: 1.2, dot: 12 }),
      rexL(PT, 'I only ever wanted to watch something real happen. Guess I finally did.', {
        pace: 1.2,
        dot: 12,
      }),
    ],
  },
  idol: {
    name: 'The Golden Idol',
    title: 'The Golden Idol — Ruler of the Kingdom of Clout',
    card: ['THE GOLDEN IDOL', 'Ruler of the Kingdom of Clout'],
    say: 'It promised that nobody would ever be forgotten',
    weak: 'Gold warnings can be parried; red ones must be dodged. Every big move leaves it open for a moment. Break its posture to Sever. When the screen turns gold, run to the light.',
    vuln: 'bleed',
    hp: 1900,
    spd: 2.7,
    r: 1.7,
    h: 1.6,
    ty: 1,
    hg: 3.95,
    boss: 1,
    phases: 1,
    keep: 4.5,
    camZ: 1.36,
    camL: 0.22,
    camY: 2,
    fxc: 0xffc23a,
    mkf: idolFigure,
    mkAnim: idolAnim,
    mkThink: idolThink,
    mkGuard: guard,
    onDie: idolDown,
    near: ['islam'],
    far: ['icrate'],
    rageNear: [],
    rageFar: [],
    intro: (PT) => [
      idolL(PT, 'WELCOME. WELCOME, WELCOME. Smash that— we— I— welcome.', { pace: 0.9 }),
      idolL(PT, 'We promised nobody would ever be forgotten. Look how many of us there are now.', {
        pace: 1.1,
      }),
      heroLine(PT, "Who's actually in there?"),
      idolL(PT, 'EVERYONE. Like. Subscribe. Stay. STAY. STAY FOREVER.', {
        cls: 'kill',
        pace: 0.6,
        dot: 4,
      }),
    ],
  },
});
for (const [k, v] of Object.entries({
  chaser: {
    name: 'Clout Chaser',
    mv: 'flank',
    say: 'Will do anything for a shout-out',
    weak: 'Rushes in from the side. Parry the dash.',
    vuln: 'bleed',
    fig: 'grunt',
    tint: 0xff9ad8,
    scale: 0.9,
    cost: 0.6,
    pool: 'light',
    hp: 42,
    spd: 6.4,
    r: 0.42,
    h: 0.5,
    hold: 4,
    stam: 2,
    rest: 0.7,
    flank: 1,
    atk: ['dart', 'nip', 'pounce'],
  },
  fan: {
    name: 'Fan',
    say: 'Unboxed and overjoyed to be here',
    weak: 'Fragile. One good swing.',
    vuln: 'wind',
    fig: 'grunt',
    tint: 0xffd76a,
    scale: 0.74,
    cost: 0.4,
    pool: 'light',
    hp: 28,
    spd: 6,
    r: 0.38,
    h: 0.4,
    hold: 3.6,
    stam: 2,
    rest: 0.7,
    atk: ['nip', 'dart'],
  },
}))
  Object.defineProperty(TYPES, k, { value: { ...v, atk0: v.atk }, enumerable: false });
/* the scripted talk screen (npcs.js script) for boss intros and outros; skipped in automated runs unless window.__forceBossTalk */
// a boss's last words wait (up to ~8 s, same wave only) while a loot screen or another talk is open
function talkScene(make, done, n = 0, r = G.round) {
  if ((window.__manual && !window.__forceBossTalk) || P.st === 'dead' || G.round !== r) {
    done?.();
    return;
  }
  if (G.mode !== 'play') {
    if (n < 32 && ['found', 'pick', 'roll', 'prize', 'build', 'pause', 'talk'].includes(G.mode))
      setTimeout(() => talkScene(make, done, n + 1, r), 250);
    else done?.();
    return;
  }
  Promise.all([import('../story/npcs.js'), import('../story/portraits.js')])
    .then(([N, PT]) => {
      if (!N.script(make(PT), done)) done?.();
    })
    .catch((err) => {
      console.warn('boss talk', err);
      done?.();
    });
}
// a boss enters: its intro conversation, then the title card and its foe card
export function bossIntro(e) {
  const T = TYPES[e.type],
    card = () => {
      banner(T.card?.[0] || T.name, T.card?.[1] || T.say, 3.6);
      foeCard([T], 6);
      sfx.roar();
    };
  e.cd = Math.max(e.cd, 3);
  if (T.intro) talkScene(T.intro, card);
  else card();
}
const inArena = (x, z, m = 2) => {
  if (!(G.boss || G.sub)) return [x, z];
  const dx = x - home.x,
    dz = z - home.z,
    l = Math.hypot(dx, dz),
    R = PLAZA - m;
  return l > R ? [home.x + (dx * R) / l, home.z + (dz * R) / l] : [x, z];
};
/* what the player just did, and the boss's answer */
function watch(e, dt) {
  const s = P.st,
    fresh = (s !== e.wS || P.t < e.wT) && ACTS.includes(s);
  e.wS = s;
  e.wT = P.t;
  if (e.rpar > 0) e.rpar -= dt;
  if (e.evade > 0) e.evade -= dt;
  e.mcd -= dt;
  if (
    !fresh ||
    !e.mirror ||
    e.dead ||
    e.broke > 0 ||
    ['stun', 'roar', 'spawn'].includes(e.st) ||
    e.hold
  )
    return;
  const h = e.hist,
    M = e.M,
    { x, z } = e.pos,
    top = 3.3 * e.f.s,
    free = e.st === 'idle',
    near = dist(e.pos, P.pos) < 10;
  if (h.length && G.t - h.at(-1).t > 3.5) h.length = 0;
  h.push({ a: s, t: G.t });
  if (h.length > 3) h.shift();
  if (h.length === 3 && h.every((q) => q.a === s)) {
    h.length = 0;
    e.reads = (e.reads || 0) + 1;
    e.say2 = ['PREDICTABLE', '#ff3a3a', 1.8];
    num(x, top, z, 'PREDICTABLE!', '#ff4a6a', 42);
    sfx.horn();
    ringFx(x, z, 3.2, 0xff4a6a, 0.5, 3);
    if (s === 'light') {
      if (free && near) e.rpar = 0.65;
      else e.q.push({ n: M.counter, w: 0.1 });
    } else if (s === 'heavy') {
      if (free && M.heavy === 'rside') begin(e, 'rside');
      e.q.push({ n: M.read.heavy, w: 0.05 });
    } else if (s === 'roll') {
      if (M.roll) {
        e.land = { x: P.pos.x + P.dir.x * 3.4, z: P.pos.z + P.dir.z * 3.4 };
        e.q.push({ n: M.roll, w: 0.12 });
      }
      e.q.push({ n: M.read.roll, w: 0 });
    } else e.q.push({ n: M.read[s], w: 0.1 });
    return;
  }
  if (h.length === 3 && new Set(h.map((q) => q.a)).size === 3 && G.t > (e.vT || 0)) {
    h.length = 0;
    e.vT = G.t + 7;
    num(x, top, z, 'UNREADABLE?!', '#8ff0dc', 36);
    e.say2 = ['???', '#8ff0dc', 1.5];
    sfx.pop?.();
    chip(e, 24);
    if (free) {
      stun(e, 1.2);
      e.pres = (e.pres0 || 0.4) * 1.6;
      e.presT = 4;
    }
    return;
  }
  if (!free || !near || e.mcd > 0) return;
  const a = M[s];
  if (!a) return;
  e.mcd = M.cd;
  if (s === 'roll') {
    e.land = { x: P.pos.x + P.dir.x * 3.4, z: P.pos.z + P.dir.z * 3.4 };
    e.q.push({ n: a, w: 0.22 });
    if (M.follow && Math.random() < 0.55) e.q.push({ n: M.follow, w: 0 });
  } else if (s === 'heavy' && a === 'rside') {
    begin(e, 'rside');
    if (M.follow && Math.random() < 0.45) e.q.push({ n: M.follow, w: 0.05 });
  } else e.q.push({ n: a, w: s === 'parry' ? 0.2 : 0.35 });
}
function runQ(e, dt) {
  if (e.presT > 0 && (e.presT -= dt) <= 0) e.pres = e.pres0 || 0.4;
  if (!e.q.length || P.st === 'dead') return;
  const it = e.q[0];
  it.age = (it.age || 0) + dt;
  if (it.age > 3) {
    e.q.shift();
    return;
  }
  if ((it.w -= dt) > 0 || e.st !== 'idle' || e.broke > 0) return;
  e.q.shift();
  if (it.n === '@guard') {
    e.rpar = 0.7;
    num(e.pos.x, 3 * e.f.s, e.pos.z, 'Mirrored', '#8ff0dc', 22);
    ringFx(e.pos.x, e.pos.z, 2.2 * e.f.s, 0x8ff0dc, 0.35, 3);
    return;
  }
  if (ATK[it.n]) begin(e, it.n);
}
// hits that land while the boss evades miss; a melee hit into its parry stance is countered: the player reels and eats a quick riposte
function guard(e, dir, o) {
  if (e.evade > 0) {
    if (G.t - (e.evT || 0) > 0.3) {
      e.evT = G.t;
      num(e.pos.x, 3 * e.f.s, e.pos.z, 'Missed', '#ff9ad8', 22);
    }
    return true;
  }
  if (!(e.rpar > 0) || o.dot) return false;
  e.rpar = 0;
  const { x, z } = e.pos,
    h = 1.5 * e.f.s;
  sfx.parry(1);
  sfx.slam();
  shake(0.45);
  hitstop(0.08);
  flash(x, h, z, 0x8ff0dc, 220);
  sparks(40, x, h, z, 0x8ff0dc, { spd: 14 });
  sparks(16, x, h, z, 0xffffff, { spd: 9 });
  ringFx(x, z, 3.4, 0x8ff0dc, 0.4, 3);
  num(x, 3.2 * e.f.s, z, e.type === 'rex' ? 'COUNTERED!' : 'BLOCKED!', '#8ff0dc', 38);
  e.say2 = ['GET READ', '#8ff0dc', 1.4];
  if (dist(e.pos, P.pos) < 7.5 && P.st !== 'dead') {
    P.act?.end?.();
    P.act = null;
    P.buf = null;
    P.st = 'hurt';
    P.t = -0.15;
    P.sta = Math.max(0, P.sta - 25);
    P.staD = 0.8;
    const y = yawTo(e.pos, P.pos);
    P.kn.set(Math.sin(y) * 11, 0, Math.cos(y) * 11);
  }
  untele(e);
  e.q = [{ n: e.M.counter, w: 0 }];
  e.st = 'idle';
  e.cd = 0.2;
  return true;
}

export { REXM, watch, runQ, talkScene, IDOLM, inArena, HP2 };
