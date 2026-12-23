// The Big Slime and the Gallows Wraith: their attacks, the extra moves other foes share (MOVE), grabs, splitting and merging, animation.
import { THREE, scene, TAU, rnd, clamp, angd, dist, yawTo } from '../core/core.js';
import { SW, slimeFigure, wraithFigure, spring, kick } from '../animation/models.js';
import { puff, sparks, ringFx, telegraph, kill, sfx } from '../effects/fx.js';
import { G, P, L, shake } from '../core/state.js';
import { grp, G_E, G_S, G_P, G_D, solid, open, los, props, mow } from '../world/world.js';
import { hurt } from '../player/player.js';
import { num, toast } from '../ui/ui.js';
import { afflict } from '../combat/status.js';
import { ATK, TYPES } from './foeData.js';
import { ringHaz, D, patchHaz, orb, pryA } from './foeAttacks.js';
import { removeFoe, spawn, stun, begin, windT, untele } from './foeBrain.js';

/* ───────── the Big Slime and the Gallows Wraith ─────────
   Moves that need more than a swing carry x:'name' and live in MOVE: hit(e,a) fires once at the strike (return true to skip the default hit),
   run(e,dt,v) drives a whole move frame by frame in the 'xact' state (v is the velocity it asks for) and returns true when it is over. */
const CAP = 18,
  drop = (e) => {
    const i = L.enemies.indexOf(e);
    if (i >= 0) L.enemies.splice(i, 1);
    removeFoe(e);
  };
Object.assign(ATK, {
  sslap: { shape: 'arc', r: 3.4, a: 2.1, wind: 0.7, rec: 0.8, dmg: 15, sw: 'h', near: 3.3, kn: 12 },
  shop: {
    kind: 'leap',
    small: 1,
    r: 2.8,
    ring: 7,
    hgt: 1.7,
    rng: 7.5,
    wind: 0.62,
    rec: 0.28,
    dmg: 13,
    sw: 'v',
    near: 11,
    min: 2.6,
    np: 1,
    x: 'hop',
    next: 'shop2',
  },
  shop2: {
    kind: 'leap',
    small: 1,
    r: 2.8,
    ring: 7,
    hgt: 1.7,
    rng: 7.5,
    wind: 0.5,
    rec: 0.28,
    dmg: 13,
    sw: 'v',
    np: 1,
    x: 'hop',
    next: 'shop3',
    nolist: 1,
  },
  shop3: {
    kind: 'leap',
    small: 1,
    r: 2.8,
    ring: 9,
    hgt: 1.7,
    rng: 7.5,
    wind: 0.5,
    rec: 0.9,
    dmg: 15,
    sw: 'v',
    np: 1,
    x: 'hop',
    nolist: 1,
  },
  sleap: {
    kind: 'leap',
    r: 4.8,
    ring: 17,
    hgt: 6.5,
    rng: 15,
    wind: 1.55,
    rec: 1.4,
    dmg: 30,
    sw: 'v',
    near: 17,
    min: 5.5,
    np: 1,
    x: 'flop',
  },
  sspit: { kind: 'globs', n: 3, wind: 0.9, rec: 1, dmg: 9, sw: 'o', near: 13, min: 3.2, x: 'spit' },
  sroll: {
    shape: 'line',
    len: 9,
    w: 2.8,
    wind: 1,
    rec: 1.2,
    dmg: 15,
    sw: 'c',
    near: 15,
    min: 4,
    np: 1,
    x: 'roll',
  },
  sengulf: {
    shape: 'line',
    len: 5,
    w: 2.4,
    wind: 0.9,
    rec: 1.1,
    dmg: 6,
    sw: 't',
    near: 5.2,
    min: 1.4,
    np: 1,
    x: 'engulf',
  },
  sdivide: {
    kind: 'divide',
    wind: 1.1,
    rec: 0.9,
    dmg: 0,
    sw: 'c',
    near: 99,
    nolist: 1,
    x: 'divide',
  },
  mslap: { shape: 'arc', r: 2.5, a: 2, wind: 0.55, rec: 0.6, dmg: 9, sw: 'h', near: 2.5, step: 3 },
  mhop: {
    kind: 'leap',
    small: 1,
    r: 2.1,
    ring: 5,
    hgt: 1.4,
    rng: 7,
    wind: 0.55,
    rec: 0.5,
    dmg: 9,
    sw: 'v',
    near: 9,
    min: 2,
    np: 1,
    x: 'hop',
  },
  mspit: { kind: 'globs', n: 1, wind: 0.7, rec: 0.6, dmg: 6, sw: 'o', near: 10, min: 3, x: 'spit' },
  snip: { shape: 'arc', r: 2, a: 1.8, wind: 0.36, rec: 0.3, dmg: 5, sw: 'h', near: 2, step: 4 },
  wsl1: {
    shape: 'arc',
    r: 3.7,
    a: 2.3,
    wind: 0.55,
    rec: 0.04,
    dmg: 11,
    sw: 'h',
    near: 3.6,
    next: 'wsl2',
    step: 4,
  },
  wsl2: {
    shape: 'arc',
    r: 3.7,
    a: 2.3,
    wind: 0.36,
    rec: 0.04,
    dmg: 11,
    sw: 'b',
    next: 'wsl3',
    step: 4,
    nolist: 1,
  },
  wsl3: {
    shape: 'arc',
    r: 3.9,
    a: 2.6,
    wind: 0.7,
    rec: 1,
    dmg: 19,
    sw: 'v',
    dly: 1,
    kn: 13,
    nolist: 1,
  },
  wscythe: {
    shape: 'arc',
    r: 4.8,
    a: 3.5,
    wind: 1.05,
    rec: 1,
    dmg: 17,
    sw: 'h',
    near: 4.4,
    kn: 14,
  },
  wsouls: {
    kind: 'souls',
    n: 3,
    wind: 0.95,
    rec: 1.1,
    dmg: 10,
    sw: 'c',
    near: 16,
    min: 3.5,
    x: 'souls',
    cdn: 3,
  },
  wposs: {
    shape: 'line',
    len: 5,
    w: 2,
    wind: 0.8,
    rec: 1,
    dmg: 5,
    sw: 't',
    near: 5.4,
    min: 1.6,
    np: 1,
    x: 'poss',
    cdn: 6,
  },
  wblink: {
    kind: 'blink2',
    wind: 0.45,
    rec: 0.12,
    dmg: 1,
    sw: 'c',
    near: 30,
    min: 3.2,
    np: 1,
    x: 'wblink',
    next: 'bcut',
    cdn: 5,
  },
  bcut: { shape: 'arc', r: 3.5, a: 2.6, wind: 0.5, rec: 0.85, dmg: 16, sw: 'h', np: 1, nolist: 1 },
  shriek: {
    shape: 'circle',
    r: 7.2,
    wind: 1.15,
    rec: 0.9,
    dmg: 7,
    sw: 'c',
    np: 1,
    near: 10,
    x: 'shriek',
    cdn: 11,
  },
  wecho: { kind: 'echo', wind: 0.95, rec: 0.9, dmg: 0, sw: 'c', near: 30, x: 'echo', cdn: 15 },
  wdec: { shape: 'arc', r: 2.8, a: 1.9, wind: 0.7, rec: 0.8, dmg: 4, sw: 'h', near: 2.8 },
});
const slimeBase = {
  vuln: 'burn',
  mv: 'free',
  mass: 4,
  stam: 3,
  rest: 1.2,
  inflict: ['poison', 30],
  slime: 1,
  fxc: 0x8dff5a,
  hg: 2.3,
  ty: 1,
  mkf: slimeFigure,
  mkAnim: slimeAnim,
  mkThink: slimeThink,
};
Object.assign(TYPES, {
  slime: {
    ...slimeBase,
    name: 'Big Slime',
    say: 'Heavy. Ate a knight once and is still hungry',
    weak: 'Dodge the red leap and roll, parry the gold slap, and burn it: it splits in two, then in two again.',
    from: 4,
    solo: 1,
    cap: (r) => 1 + (r > 12),
    at: ['Mire of Lanterns'],
    odds: 0.12,
    cost: 4.4,
    hp: 200,
    spd: 3.3,
    r: 1.1,
    cr: 0.95,
    h: 0.7,
    hold: 5.5,
    onDie: (e) => splitInto(e, 'slimeM', 2, 1),
    atk: ['sslap', 'sslap', 'shop', 'sleap', 'sspit', 'sroll', 'sengulf'],
  },
  wraith: {
    vuln: 'curse',
    mv: 'free',
    name: 'Gallows Wraith',
    say: 'Floats, fades and holds a grudge. Mostly the grudge',
    weak: 'Parry the gold sweep and its soul orbs, wait out the shimmer when it phases, and curse it.',
    from: 6,
    solo: 1,
    cap: (r) => 1 + (r > 10),
    at: ['Gallows Wood', 'Ossuary Steps', 'Burnt Chapel'],
    odds: 0.08,
    cost: 3.8,
    hp: 160,
    spd: 3.6,
    r: 0.5,
    cr: 0.42,
    h: 0.5,
    fly: 1,
    ty: 1,
    hg: 2.4,
    hold: 5,
    stam: 3,
    rest: 1.1,
    inflict: ['curse', 32],
    fxc: 0x6ff0e0,
    mkf: wraithFigure,
    mkPost: wraithPost,
    mkThink: wraithThink,
    atk: ['wsl1', 'wsl1', 'wscythe', 'wsouls', 'wposs', 'wblink'],
  },
});
for (const [k, v] of Object.entries({
  slimeM: {
    ...slimeBase,
    mass: 2,
    name: 'Slimeling',
    say: 'Half a slime and twice the grudge',
    weak: 'Falls apart into two small ones.',
    cost: 1.2,
    hp: 70,
    spd: 3.9,
    r: 0.7,
    cr: 0.55,
    h: 0.4,
    scale: 0.62,
    hold: 4,
    stam: 2,
    onDie: (e) => splitInto(e, 'slimeS', 2),
    atk: ['mslap', 'mhop', 'mspit'],
  },
  slimeS: {
    ...slimeBase,
    mass: 1,
    name: 'Slimelet',
    say: 'Quick and bitey',
    weak: 'Touch for three seconds and they merge back.',
    cost: 0.5,
    pool: 'light',
    hp: 26,
    spd: 5.6,
    r: 0.42,
    cr: 0.4,
    h: 0.25,
    scale: 0.36,
    hold: 3,
    stam: 2,
    rest: 0.7,
    atk: ['snip'],
  },
  echo: {
    name: 'Echo',
    mv: 'free',
    vuln: 'curse',
    cost: 0.05,
    pool: 'light',
    hp: 1,
    spd: 4.2,
    r: 0.5,
    cr: 0.42,
    h: 0.5,
    fly: 1,
    ty: 1,
    hg: 2.4,
    hold: 6,
    stam: 2,
    rest: 0.8,
    decoy: 1,
    fxc: 0x6ff0e0,
    mkf: (s) => wraithFigure(s, 1),
    mkPost: wraithPost,
    mkThink: wraithThink,
    atk: ['wdec'],
  },
}))
  Object.defineProperty(TYPES, k, { value: { ...v, atk0: v.atk }, enumerable: false });
TYPES.slime.atk0 = TYPES.slime.atk;
TYPES.wraith.atk0 = TYPES.wraith.atk; // medium, small and decoy are never listed (not in the catalogue, not dealt into waves)
const MOVE = {
  hop: {
    hit(e, a) {
      ringHaz(e.pos.x, e.pos.z, e, a.ring, D(e, a.dmg * 0.7));
      puff(14, e.pos.x, 0.2, e.pos.z, 0x6ee890, { spd: 4, up: 2, size: 0.9, power: 0.6 });
      sfx.slam();
      if (e.f.s > 0.5) shake(0.22);
    },
  },
  flop: {
    hit(e, a) {
      const { x, z } = e.pos;
      puff(60, x, 0.3, z, 0x6ee890, { spd: 11, up: 3, size: 1.7, life: 1, power: 0.7 });
      ringFx(x, z, a.r, 0x9fff8a, 0.5, 3);
      ringFx(x, z, a.ring * 0.6, 0x6ee890, 0.8, 2);
      sfx.pop();
      patchHaz(x, z, 3.4, 0.1, 4, 'slow', 0x6ee890);
    },
  },
  spit: {
    hit(e, a) {
      for (let i = 0; i < a.n; i++)
        L.timers.push({
          t: i * 0.32,
          f: () => {
            if (!e.dead) glob(e, D(e, a.dmg), i ? 1.6 : 0);
          },
        });
      sfx.roll();
      return true;
    },
  },
  divide: {
    hit(e) {
      splitInto(e, 'slimeM', 2, 1);
      e.rage = 1;
      e.shr = 0.86;
      e.atk0 = [...e.atk0, 'sroll', 'sleap'];
      num(e.pos.x, 3, e.pos.z, 'SPLIT!', '#8dff5a', 32);
      shake(0.5);
      sfx.roar();
      ringFx(e.pos.x, e.pos.z, 6, 0x8dff5a, 0.7, 3);
      return true;
    },
  },
  roll: {
    init(e, a) {
      e.rl = { t: 0, dir: e.yaw, nt: 0, hits: 0 };
    },
    run(e, dt, v) {
      const r = e.rl,
        a = e.atk;
      r.t += dt;
      if (r.t > 0.5 && dist(e.pos, P.pos) > 12)
        r.dir += clamp(angd(r.dir, yawTo(e.pos, P.pos)), -1.8 * dt, 1.8 * dt); // strays curve back toward you
      let dx = Math.sin(r.dir),
        dz = Math.cos(r.dir),
        px = e.pos.x,
        pz = e.pos.z;
      const bump = (nx, nz) => {
        if (nx !== 0 && nz !== 0) {
          dx = -dx;
          dz = -dz;
        } else if (nx !== 0) dx = -dx;
        else dz = -dz;
        r.dir = Math.atan2(dx, dz);
        r.hits++;
        shake(0.35);
        sfx.slam();
        puff(16, px, 0.4, pz, 0x6ee890, { spd: 6, up: 3, size: 1, power: 0.6 });
        e.f.sp.wob && kick(e.f, 'wob', 9);
      };
      const ax = solid(px + dx * 1.7, pz),
        az = solid(px, pz + dz * 1.7);
      if (ax || az || solid(px + dx * 1.7, pz + dz * 1.7)) {
        bump(ax ? 1 : 0, az ? 1 : ax ? 0 : 1);
      }
      for (const q of props)
        if (q.pillar && dist(q, e.pos) < q.r + e.r + 0.3) {
          const nx = px - q.x,
            nz = pz - q.z,
            l = Math.hypot(nx, nz) || 1,
            dd = (dx * nx) / l + (dz * nz) / l;
          if (dd < 0) {
            dx -= (2 * dd * nx) / l;
            dz -= (2 * dd * nz) / l;
            r.dir = Math.atan2(dx, dz);
            shake(0.3);
            sfx.slam();
          }
        }
      const s = 11 * Math.min(1, r.t / 0.35);
      v.x = dx * s;
      v.z = dz * s;
      v.arm = SW.c[1];
      e.yaw = r.dir;
      e.f.roll = (e.f.roll || 0) + (s * dt) / 1.2;
      puff(1, px, 0.3, pz, 0x6ee890, { spd: 1, up: 0.6, size: 0.8, life: 0.4, power: 0.5 });
      mow(px, pz, 1.5);
      if (G.t > r.nt && P.inv <= 0 && P.st !== 'dead' && dist(e.pos, P.pos) < e.r + 0.55) {
        r.nt = G.t + 0.6;
        hurt(D(e, a.dmg), e, 0, 14);
      }
      return r.t > 2.5;
    },
  },
  engulf: {
    init(e) {
      e.xg = { t: 0 };
    },
    run(e, dt, v) {
      const g = e.xg;
      if (e.hold) return holdTick(e, dt, v);
      g.t += dt;
      v.x = Math.sin(e.yaw) * 13;
      v.z = Math.cos(e.yaw) * 13;
      v.arm = SW.t[1];
      puff(1, e.pos.x, 0.4, e.pos.z, 0x6ee890, { spd: 1, size: 0.9, life: 0.4 });
      if (P.st !== 'dead' && P.inv <= 0 && dist(e.pos, P.pos) < e.r + 0.75) {
        grab(e, 'engulf');
        return false;
      }
      return g.t > 0.42;
    },
  },
  poss: {
    init(e) {
      e.xg = { t: 0 };
    },
    run(e, dt, v) {
      const g = e.xg;
      if (e.hold) return holdTick(e, dt, v);
      g.t += dt;
      v.x = Math.sin(e.yaw) * 15;
      v.z = Math.cos(e.yaw) * 15;
      v.arm = SW.t[1];
      puff(1, e.pos.x, 1.2, e.pos.z, 0x6ff0e0, { spd: 1, size: 0.9, life: 0.4 });
      if (P.st !== 'dead' && P.inv <= 0 && dist(e.pos, P.pos) < e.r + 0.8) {
        grab(e, 'poss');
        return false;
      }
      return g.t > 0.36;
    },
  },
  souls: {
    hit(e, a) {
      const n = a.n + (e.rage ? 2 : 0);
      for (let i = 0; i < n; i++)
        L.timers.push({
          t: i * 0.14,
          f: () => {
            if (!e.dead) orb(e, e.yaw + (i - (n - 1) / 2) * 0.55, D(e, a.dmg), 5.8, 0, 1.5, 5.5);
          },
        });
      sfx.horn();
      return true;
    },
  },
  wblink: {
    hit(e) {
      const { x, z } = e.pos;
      puff(34, x, 1.3, z, 0x6ff0e0, { spd: 4, up: 3, size: 1.1, power: 0.8 });
      ringFx(x, z, 2.4, 0x6ff0e0, 0.4, 3);
      sfx.dash();
      let nx = x,
        nz = z;
      for (let i = 0; i < 10; i++) {
        const y = P.yaw + Math.PI + rnd(-1.9, 1.9),
          r = rnd(2.3, 2.9),
          cx = P.pos.x + Math.sin(y) * r,
          cz = P.pos.z + Math.cos(y) * r;
        if (open(cx, cz) && !solid(cx, cz)) {
          nx = cx;
          nz = cz;
          break;
        }
      }
      e.body.setTranslation({ x: nx, y: e.off + 0.02, z: nz }, true);
      e.pos.set(nx, 0, nz);
      e.yaw = yawTo(e.pos, P.pos);
      e.f.g.rotation.y = e.yaw;
      e.al = 0.15;
      puff(34, nx, 1.3, nz, 0x6ff0e0, { spd: 4, up: 3, size: 1.1, power: 0.8 });
      ringFx(nx, nz, 2.4, 0xff6a40, 0.4, 3);
      return true;
    },
  },
  shriek: {
    hit(e, a) {
      const { x, z } = e.pos;
      ringFx(x, z, a.r, 0x6ff0e0, 0.8, 3);
      ringFx(x, z, a.r * 0.6, 0xffffff, 0.5, 2);
      puff(40, x, 1.4, z, 0x6ff0e0, { spd: 9, up: 2, size: 1.2, life: 0.8, power: 0.7 });
      shake(0.5);
      sfx.roar();
      if (dist(e.pos, P.pos) < a.r && P.inv <= 0 && P.st !== 'dead') {
        afflict('slow', 100);
        num(P.pos.x, 3.1, P.pos.z, 'Slowed', '#8fcfbf', 24);
      }
    },
  },
  echo: {
    hit(e) {
      const live = L.enemies.filter((o) => o.decoy && !o.dead).length,
        n = Math.min(2 - live, CAP - L.enemies.length);
      for (let i = 0; i < n; i++) {
        let x = P.pos.x,
          z = P.pos.z;
        for (let q = 0; q < 10; q++) {
          const y = yawTo(P.pos, e.pos) + (i ? 1 : -1) * rnd(1, 2.2),
            r = rnd(4, 6),
            cx = P.pos.x + Math.sin(y) * r,
            cz = P.pos.z + Math.cos(y) * r;
          if (open(cx, cz) && !solid(cx, cz)) {
            x = cx;
            z = cz;
            break;
          }
        }
        const c = spawn('echo', x, z, { yaw: yawTo({ x, z }, P.pos) });
        c.life = 7;
        c.cd = rnd(0.6, 1.2);
        puff(24, x, 1.2, z, 0x6ff0e0, { spd: 3, up: 3, size: 1, power: 0.7 });
        ringFx(x, z, 2, 0x6ff0e0, 0.4, 3);
      }
      num(e.pos.x, 3.2, e.pos.z, 'Echo', '#6ff0e0', 24);
      sfx.horn();
      return true;
    },
  },
};
/* the swallow and the possession: the player is pinned to the holder; mashing any action (attack, roll, parry) breaks free, otherwise it keeps hurting */
const HOLD = {
  engulf: {
    need: 6,
    time: 3.4,
    tick: 0.65,
    dmg: 4,
    k: 'poison',
    say: 'Engulfed!',
    hint: 'Mash to break free',
    col: 0x8dff5a,
    ahead: 0.15,
  },
  poss: {
    need: 7,
    time: 3.8,
    tick: 0.7,
    dmg: 4,
    drain: 1,
    say: 'Possessed!',
    hint: 'Mash to break free',
    col: 0x6ff0e0,
    ahead: 1,
  },
};
function grab(e, mode) {
  const H = HOLD[mode];
  e.hold = { H, t: 0, m: 0, tk: H.tick * 0.5, lh: P.lhT, ra: P.rollAt, pa: P.parryAt, bf: !!P.buf };
  P.held = e;
  P.hop = 1.2;
  P.act?.end?.();
  P.act = null;
  P.buf = null;
  P.st = 'idle';
  e.col.setCollisionGroups(grp(G_E, G_S | G_E | G_D));
  sfx.slam();
  shake(0.4);
  ringFx(e.pos.x, e.pos.z, 3, H.col, 0.4, 3);
  num(P.pos.x, 3, P.pos.z, H.say, '#ff7a5a', 32);
  toast(H.say, H.hint);
}
function holdTick(e, dt, v) {
  const h = e.hold,
    H = h.H;
  h.t += dt;
  const x = e.pos.x + Math.sin(e.yaw) * H.ahead,
    z = e.pos.z + Math.cos(e.yaw) * H.ahead;
  P.body.setTranslation({ x, y: 0.95 + (H.y || 0), z }, true);
  P.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  P.pos.set(x, 0, z);
  P.kn.set(0, 0, 0);
  v.arm = SW.c[1];
  e.f.fl = e.f.fl > 0 ? e.f.fl : 0;
  if (P.lhT !== h.lh || P.rollAt !== h.ra || P.parryAt !== h.pa || (P.buf && !h.bf)) {
    h.m++;
    sparks(6, x, 1.4, z, H.col, { spd: 6 });
  }
  h.lh = P.lhT;
  h.ra = P.rollAt;
  h.pa = P.parryAt;
  h.bf = !!P.buf;
  if (Math.random() < dt * 14)
    puff(1, x + rnd(-0.5, 0.5), rnd(0.4, 1.8), z + rnd(-0.5, 0.5), H.col, {
      up: 2,
      size: 0.5,
      life: 0.5,
      power: 0.7,
    });
  if ((h.tk -= dt) <= 0) {
    h.tk = H.tick;
    hurt(D(e, H.dmg), e, 0, 0);
    if (H.k) afflict(H.k, 22);
    if (H.drain) {
      e.hp = Math.min(e.max, e.hp + e.max * 0.02);
      num(e.pos.x, 3, e.pos.z, 'Drain', '#6ff0e0', 18);
      ringFx(x, z, 1.6, H.col, 0.3, 3);
    }
  }
  if (h.m >= H.need) {
    release(e);
    stun(e, 1.1);
    const y = yawTo(e.pos, P.pos);
    P.kn.set(Math.sin(y) * 16, 0, Math.cos(y) * 16);
    P.inv = Math.max(P.inv, 0.6);
    num(P.pos.x, 3, P.pos.z, 'Broke free!', '#ffd35a', 30);
    sfx.parry(0.8);
    ringFx(P.pos.x, P.pos.z, 3.4, 0xffd35a, 0.4, 3);
    sparks(30, x, 1.3, z, 0xffd35a, { spd: 12 });
    return true;
  }
  if (h.t > H.time || P.st === 'dead') {
    release(e);
    if (P.st !== 'dead') {
      const y = yawTo(e.pos, P.pos);
      hurt(D(e, H.dmg * 1.6), e, 0, 16);
    }
    return true;
  }
  return false;
}
function release(e) {
  if (!e.hold) return;
  e.hold = null;
  if (P.held === e) {
    P.held = null;
    P.hop = 0;
  }
  if (!e.dead) e.col?.setCollisionGroups(grp(G_E, e.fly ? G_E | G_P : G_S | G_E | G_P | G_D));
}
/* a lobbed glob of acid: shows where it lands, then leaves a poisonous puddle */
function glob(e, dmg, sp) {
  const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8dff5a).multiplyScalar(1.3) }),
    ),
    a = e.pos.clone(),
    R = 1.8,
    T = 0.95;
  scene.add(m);
  let bx = P.pos.x + P.vx * 0.45 + rnd(-sp, sp),
    bz = P.pos.z + P.vz * 0.45 + rnd(-sp, sp);
  if (solid(bx, bz)) {
    bx = P.pos.x;
    bz = P.pos.z;
  }
  let t = 0;
  const tele = telegraph({ shape: 'circle', r: R }, bx, bz, 0);
  sfx.roll();
  L.haz.push({
    end() {
      kill(m);
      kill(tele);
    },
    u(dt) {
      t += dt;
      const k = Math.min(1, t / T);
      m.position.set(
        a.x + (bx - a.x) * k,
        1.6 * (1 - k) + Math.sin(k * Math.PI) * 3.6 + 0.3,
        a.z + (bz - a.z) * k,
      );
      m.scale.setScalar(1 + 0.25 * Math.sin(t * 30));
      if (Math.random() < 0.5)
        puff(1, m.position.x, m.position.y, m.position.z, 0x8dff5a, {
          spd: 0.4,
          up: 0.3,
          size: 0.5,
          life: 0.3,
        });
      tele.material.uniforms.p.value = k;
      if (k < 1) return false;
      puff(22, bx, 0.3, bz, 0x8dff5a, { spd: 5, up: 4, size: 1, life: 0.5 });
      ringFx(bx, bz, R, 0x8dff5a, 0.4, 2.4);
      sfx.pop();
      if (dist({ x: bx, z: bz }, P.pos) < R + 0.2 && los({ x: bx, z: bz }, P.pos))
        hurt(dmg, e, 0, 7);
      patchHaz(bx, bz, R + 0.3, 0.05, 5, 'poison', 0x8ccc3a);
      return true;
    },
  });
}
/* splitting: n smaller slimes burst out of e (never past the cap on foes alive) */
function splitInto(e, to, n, burst) {
  n = Math.min(n, CAP - L.enemies.length);
  for (let i = 0; i < n; i++) {
    const a = e.yaw + (i ? Math.PI : 0) + 1.57 + rnd(-0.5, 0.5),
      r = e.r * 0.9;
    let x = e.pos.x + Math.sin(a) * r,
      z = e.pos.z + Math.cos(a) * r;
    if (!open(x, z)) {
      x = e.pos.x;
      z = e.pos.z;
    }
    const c = spawn(to, x, z, { yaw: a }),
      k = burst ? 11 : 8;
    c.kn.set(Math.sin(a) * k, 0, Math.cos(a) * k);
    c.cd = rnd(0.7, 1.4);
    c.merged = e.merged;
    c.nomerge = !!e.merged;
  }
  puff(34, e.pos.x, e.f.s * 1.2, e.pos.z, 0x6ee890, {
    spd: 6,
    up: 4,
    size: 1.3,
    life: 0.8,
    power: 0.7,
  });
  ringFx(e.pos.x, e.pos.z, 4, 0x6ee890, 0.5, 2.4);
  sfx.pop();
}
function merge(a, b) {
  const x = (a.pos.x + b.pos.x) / 2,
    z = (a.pos.z + b.pos.z) / 2,
    hp = (a.hp / a.max + b.hp / b.max) / 2;
  for (const q of [a, b]) {
    q.dead = true;
    drop(q);
  }
  const m = spawn('slimeM', x, z, { yaw: a.yaw });
  m.merged = 1;
  m.hp = Math.max(m.max * 0.35, m.max * hp);
  num(x, 2, z, 'Merged', '#8dff5a', 22);
  puff(26, x, 0.8, z, 0x8dff5a, { spd: 4, up: 3, size: 1, power: 0.7 });
  ringFx(x, z, 3, 0x8dff5a, 0.5, 2.4);
  sfx.pick();
}
function slimeThink(e, dt) {
  if (e.type === 'slime' && !e.split && e.hp < e.max * 0.5 && e.st === 'idle' && !e.hold) {
    e.split = 1;
    begin(e, 'sdivide');
  }
  if (e.type === 'slimeS' && !e.nomerge && e.st !== 'spawn') {
    let o = null;
    for (const q of L.enemies)
      if (
        q !== e &&
        q.type === 'slimeS' &&
        !q.dead &&
        !q.nomerge &&
        q.st !== 'spawn' &&
        dist(q.pos, e.pos) < 1.7
      ) {
        o = q;
        break;
      }
    if (o) {
      e.mt = (e.mt || 0) + dt;
      if (Math.random() < dt * 6)
        puff(1, (e.pos.x + o.pos.x) / 2, 0.6, (e.pos.z + o.pos.z) / 2, 0x8dff5a, {
          up: 2,
          size: 0.45,
          life: 0.4,
        });
      if (e.mt > 3 && L.enemies.indexOf(e) < L.enemies.indexOf(o)) merge(e, o);
    } else e.mt = Math.max(0, (e.mt || 0) - dt * 2);
  }
}
// hopping: the body only travels while it is in the air; a crouch before and a squash after each hop
function hopMul(e, dt, vx, vz) {
  const mv = Math.hypot(vx, vz) > 0.5,
    p0 = e.hph || 0;
  let p = p0;
  if (mv || p > 0) p += (dt * 1.15) / (0.3 + 0.85 * e.f.s);
  if (p >= 1) p = mv ? p - 1 : 0;
  if (p0 < 0.8 && (p >= 0.8 || p < p0) && e.f.s > 0.3) {
    if (e.f.s > 0.7) {
      shake(0.07);
      puff(5, e.pos.x, 0.15, e.pos.z, 0x6ee890, {
        spd: 2,
        up: 1,
        size: 0.8,
        life: 0.4,
        power: 0.6,
      });
    }
    if (e.f.sp.wob) kick(e.f, 'wob', (Math.random() < 0.5 ? -1 : 1) * 5);
  }
  e.hph = p;
  return p >= 0.3 && p < 0.8 ? 3.1 * Math.sin(((p - 0.3) / 0.5) * Math.PI) : 0;
}
/* slime animation: every shape change is a spring target, so it overshoots and settles like jelly (mass is kept: squash tall, widen) */
function slimeAnim(e, dt) {
  const f = e.f,
    b = f.b,
    st = e.st,
    an = e.an,
    A = e.atk,
    q = st === 'wind' ? Math.min(1, e.t / (windT(A) / (e.sp || 1))) : 0,
    ph = e.hph || 0,
    air = st === 'wind' && A.kind === 'leap' && q > 0.3,
    rolling = st === 'xact' && A.x === 'roll';
  f.t += dt;
  let sy = 1 + Math.sin(f.t * 2.2 + f.walk) * 0.035,
    sx = 1,
    sz = 1,
    rx = 0,
    rz = 0,
    hop = 0;
  if (ph > 0 && (st === 'idle' || st === 'winded' || st === 'alert')) {
    sy =
      ph < 0.3
        ? 1 - (0.3 * ph) / 0.3
        : ph < 0.45
          ? 0.7 + (0.65 * (ph - 0.3)) / 0.15
          : ph < 0.8
            ? 1.35 - (0.3 * (ph - 0.45)) / 0.35
            : 1.05 - (0.4 * (ph - 0.8)) / 0.2;
    hop = ph >= 0.4 && ph < 0.8 ? Math.sin(((ph - 0.4) / 0.4) * Math.PI) * 0.5 * f.s : 0;
  }
  if (st === 'winded') sy = 0.62 + Math.sin(f.t * 9) * 0.03;
  if (st === 'stun') sy = 0.6 + 0.05 * Math.sin(f.t * 16);
  if (st === 'spawn') sy = 0.8;
  if (st === 'wind') {
    if (an === 'sleap') {
      sy = air ? 1.45 : 1 - (0.5 * q) / 0.3;
      rz = air ? 0 : (Math.sin(f.t * 55) * 0.06 * q) / 0.3;
    } else if (A.kind === 'leap') {
      sy = air ? 1.3 : 1 - (0.4 * q) / 0.3;
    } else if (an === 'sspit' || an === 'mspit') {
      sy = 1 + 0.3 * q;
      sz = 1 + 0.15 * q;
      rz = Math.sin(f.t * 40) * 0.04 * q;
    } else if (an === 'sroll') {
      sy = 0.8 - 0.1 * q;
      sx = 1.12;
      rx = -0.1 * q;
    } else if (an === 'sengulf') {
      rx = 0.3 * q;
      sy = 1 - 0.22 * q;
      sz = 1 + 0.3 * q;
    } else if (an === 'sdivide') {
      sy = 1 + 0.14 * Math.sin(f.t * 32) * q;
      sx = 1 + 0.18 * q;
      rz = Math.sin(f.t * 47) * 0.05 * q;
    } else {
      sy = 1.1 + 0.1 * q;
      rx = -0.45 * q;
    }
  } else if (st === 'act') {
    const u = Math.min(1, e.t / (A.kind === 'leap' && !A.small ? 1.1 : 0.45));
    sy =
      (A.kind === 'leap' && !A.small ? 0.42 : 0.72) +
      (1 - (A.kind === 'leap' && !A.small ? 0.42 : 0.72)) * u;
    rx = A.shape === 'arc' ? 0.4 * (1 - u) : 0;
  } else if (st === 'xact') {
    if (rolling) {
      sy = 0.82;
      sx = 1.08;
    } else {
      sy = 0.88;
      sz = 1.3;
      rx = 0.25;
    }
  }
  const Y = spring(f, 'sy', sy, dt, 24, 0.34),
    X = spring(f, 'sx', sx, dt, 20, 0.4),
    Z = spring(f, 'sz', sz, dt, 20, 0.4),
    W = spring(f, 'wob', 0, dt, 13, 0.1),
    sh = e.shr || 1;
  b.scale.set(
    (sh * X * (1 + W * 0.04)) / Math.sqrt(Y),
    sh * Y,
    (sh * Z * (1 - W * 0.04)) / Math.sqrt(Y),
  );
  b.position.y = 1.05 * b.scale.y + hop;
  b.rotation.z = W * 0.1 + rz;
  if (rolling) b.rotation.x = f.roll || 0;
  else {
    let r = (f.roll || 0) % TAU;
    if (r > Math.PI) r -= TAU;
    if (r < -Math.PI) r += TAU;
    f.roll = r * Math.exp(-8 * dt);
    b.rotation.x = spring(f, 'rx', rx, dt, 16, 0.5) + f.roll;
  }
  f.core.rotation.y += dt * (1.3 + (st === 'wind' ? 4 * q : 0));
  f.core.position.y = spring(f, 'cl', (1 - Y) * 0.3, dt, 9, 0.35);
  f.eyes.position.y = spring(f, 'el', (1 - Y) * 0.15, dt, 13, 0.4);
  const tc = st === 'wind' && A.dmg > 0 ? (pryA(A) ? [1, 0.88, 0.4] : [1, 0.32, 0.28]) : [1, 1, 1];
  f.m.color.r += (tc[0] - f.m.color.r) * Math.min(1, dt * 12);
  f.m.color.g += (tc[1] - f.m.color.g) * Math.min(1, dt * 12);
  f.m.color.b += (tc[2] - f.m.color.b) * Math.min(1, dt * 12); // the goo takes on the colour of the warning: red can't be parried, gold can
  if (f.fl > f.pf + 0.02 && f.sp.wob) kick(f, 'wob', 7);
  f.pf = f.fl;
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
/* wraith: drifts in and out of sight, fully visible while it commits to a move; hovering, with the cloak swaying */
function wraithPost(e, dt) {
  const f = e.f,
    busy = e.st === 'wind' || e.st === 'act' || e.st === 'xact' || e.st === 'charge';
  let a;
  if (e.decoy) a = 0.3 + 0.08 * Math.sin(G.t * 9 + e.wait * 7);
  else if (e.ghost > 0) a = 0.08 + 0.14 * Math.abs(Math.sin(G.t * 38));
  else if (e.an === 'wblink' && e.st === 'wind') a = 1 - 0.92 * Math.min(1, e.t / windT(e.atk));
  else
    a = busy ? 0.96 : 0.68 + 0.2 * Math.sin(G.t * 1.3 + e.wait * 3) + (e.st === 'stun' ? 0.2 : 0);
  e.al = (e.al ?? a) + (a - (e.al ?? a)) * Math.min(1, dt * (busy ? 14 : 6));
  f.m.opacity = f.cape.material.opacity = f.fm.material.opacity = e.al;
  f.wm.opacity = e.ghost > 0 || e.decoy ? e.al : Math.max(0.85, e.al);
  const ink = e.al > 0.86 && !e.decoy;
  if (ink !== e.ink) {
    e.ink = ink;
    for (const p of f.parts) if (p.children[0]) p.children[0].visible = ink;
  }
  f.b.position.y += 0.3 + Math.sin(G.t * 1.7 + e.wait * 2) * 0.08;
  f.torso.rotation.z += Math.sin(G.t * 1.4 + e.wait) * 0.05;
  if (e.st !== 'wind' && !(f.fl > 0)) {
    const p = e.ghost > 0 ? 0.4 : 0.14 + 0.05 * Math.sin(G.t * 3);
    f.m.emissive.setRGB(p * 0.15, p * 0.8, p * 0.7);
  }
  if (e.ghost > 0 && Math.random() < dt * 50)
    sparks(1, e.pos.x + rnd(-0.5, 0.5), rnd(0.4, 2.4), e.pos.z + rnd(-0.5, 0.5), 0x6ff0e0, {
      spd: 2,
      up: 1,
      life: 0.4,
    });
}
function wraithThink(e, dt) {
  if (e.life !== undefined && (e.life -= dt) <= 0) {
    puff(24, e.pos.x, 1.4, e.pos.z, 0x6ff0e0, { spd: 3, up: 3, size: 1, power: 0.7 });
    e.dead = true;
    drop(e);
    return;
  }
  if (e.ghost > 0) {
    e.ghost -= dt;
    e.cd = Math.max(e.cd, 0.4);
    e.turn = false;
    if (e.ghost <= 0) ringFx(e.pos.x, e.pos.z, 2.6, 0x6ff0e0, 0.4, 3);
  }
  if (e.decoy) return;
  if (e.hpL === undefined) e.hpL = e.hp;
  if (e.hp < e.hpL - e.max * 0.02) {
    e.hits = (e.hits || 0) + 1;
    e.hitT = 1.5;
  }
  e.hpL = e.hp;
  if ((e.hitT -= dt) <= 0) e.hits = 0;
  if (
    e.hits >= 3 &&
    !(e.ghost > 0) &&
    G.t > (e.pcd || 0) &&
    e.st !== 'spawn' &&
    e.st !== 'stun' &&
    !(e.broke > 0)
  )
    phaseOut(e);
  if (!e.rage && e.hp < e.max * 0.5 && e.st === 'idle') {
    e.rage = 1;
    e.atk0 = [...e.atk0, 'shriek', 'wecho'];
    num(e.pos.x, 3.2, e.pos.z, 'It wails', '#6ff0e0', 26);
    ringFx(e.pos.x, e.pos.z, 5, 0x6ff0e0, 0.6, 3);
    sfx.horn();
  }
}
function phaseOut(e) {
  e.ghost = 1.1;
  e.pcd = G.t + 7;
  e.hits = 0;
  untele(e);
  release(e);
  e.st = 'idle';
  e.cd = 1.3;
  e.turn = false;
  e.back = 0;
  const ox = e.pos.x,
    oz = e.pos.z,
    y0 = yawTo(P.pos, e.pos);
  let nx = ox,
    nz = oz;
  for (let i = 0; i < 8; i++) {
    const y = y0 + rnd(-0.7, 0.7),
      r = Math.max(4, dist(e.pos, P.pos) + 3),
      cx = P.pos.x + Math.sin(y) * r,
      cz = P.pos.z + Math.cos(y) * r;
    if (open(cx, cz) && !solid(cx, cz)) {
      nx = cx;
      nz = cz;
      break;
    }
  }
  puff(30, ox, 1.4, oz, 0x6ff0e0, { spd: 4, up: 3, size: 1, power: 0.8 });
  e.body.setTranslation({ x: nx, y: e.off + 0.02, z: nz }, true);
  e.pos.set(nx, 0, nz);
  puff(30, nx, 1.4, nz, 0x6ff0e0, { spd: 4, up: 3, size: 1, power: 0.8 });
  ringFx(nx, nz, 3, 0x6ff0e0, 0.8, 3);
  num(nx, 3, nz, 'Phased out', '#6ff0e0', 26);
  sfx.pop();
}

export { MOVE, release, CAP, HOLD, holdTick, grab, hopMul };
