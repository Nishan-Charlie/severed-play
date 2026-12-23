/* steer.js — movement library for Severed's enemies. Pure ES module: no THREE, no Rapier, no DOM, no imports.
   Everything works on the ground plane (x,z). Yaw follows the game: forward = (sin yaw, cos yaw).

   WHAT IT GIVES YOU
   Every behaviour writes into a reusable `Out` (desired velocity + facing); it never moves anything itself, so enemies.js can
   add several behaviours together (weights), then call finalize() once and apply a.sd.vx / a.sd.vz to the Rapier body.
   Nothing here allocates in the per-frame path: make the objects once (at spawn / module load) and reuse them.

   AGENT = any object with { pos:{x,z}, r, yaw? }. A game enemy `e` works as is (e.pos is a THREE.Vector3, e.r, e.yaw).
   Call init(e) once at spawn: it adds e.sd (steering state: current velocity vx,vz, yaw, strafe direction, goal, slot...).
   `player` = { pos:{x,z}, vx, vz }  (the game's P).

   SETUP  (once, after world.js loads)
     import * as S from './steer.js';  import {solid,open,los,toward} from '../world/world.js';
     S.bindWorld({solid,open,los,toward});
     const hash=new S.Hash(), slots=new S.Slots({melee:3,wait:6}), out=new S.Out();

   PER FRAME (all enemies together)
     hash.build(L.enemies);                 // once per frame
     slots.begin(P, heroFacing, dt);        // heroFacing = last yaw the hero moved/aimed; stale slots free themselves
   PER ENEMY
     out.reset();
     const kind=slots.claim(e,'melee');     // 'melee' (may attack) | 'wait' (orbits at mid range) | 'none'
     S.arrive(e,slots.tx,slots.tz,e.spd,3,out);        // go to the slot (or the wait ring)
     S.separate(e,hash,out);                            // never pile up
     S.avoid(e,out);                                    // whiskers around walls and rocks
     S.faceTo(P.pos,e,out);                             // look at the hero
     S.finalize(e,out,dt,{accel:28,maxSpeed:e.spd});    // smooth, clamp, turn
     e.body.setLinvel({x:e.sd.vx,y:vy,z:e.sd.vz},true); e.yaw=e.sd.yaw;

   EXAMPLE: a rusher attack (the state object lives on the enemy: e.ch=new S.Charge() at spawn)
     e.ch.start(e,P,{aim:.7,speed:15,max:14,over:2.5,stun:1.3});   // wind-up begins (gold/red tell is enemies.js's job)
     // each frame while attacking:
     out.reset(); const ph=e.ch.step(e,P,dt,out);   // 'aim' | 'run' | 'over' | 'stun' | 'done'
     if(e.ch.hitWall){…stun it, sparks, shake…}     S.finalize(e,out,dt,{accel:90,maxSpeed:20});
   Charges cannot turn once committed; hitting a wall stuns. Same shape for Leap, Blink, Burrow, Swoop (see each class).

   CONTENTS
     setRandom, bindWorld, init, Out
     Hash                spatial hash (build, near)
     separate            soft repulsion between agents
     Slots               ring slots around the hero: limited melee slots, wait ring, ranged ring, flank slot
     seek arrive pathTo strafe orbit flank kite hold turret faceTo retreatHeal       (behaviours -> Out)
     Charge Leap Blink Burrow Swoop                                                  (stateful moves, phase string per step)
     leadAim leadPoint avoid nearestOpen pickSpot pickBlinkSpot                      (utilities)
     blend finalize angd wrap
   Cost: ~12 agents need ~12 hash queries + a few whisker probes each per frame: well under 0.1 ms. */

const TAU = Math.PI * 2,
  hyp = Math.hypot,
  sin = Math.sin,
  cos = Math.cos,
  atan2 = Math.atan2,
  abs = Math.abs,
  min = Math.min,
  max = Math.max;
let rand = Math.random;
/** Replace the random source (tests use a seeded one). */
export const setRandom = (f) => {
  rand = f;
};
const rr = (a, b) => a + rand() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const wrap = (a) => {
  a %= TAU;
  return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a;
};
/** Signed shortest angle from a to b. */
export const angd = (a, b) => wrap(b - a);

/* ───────────── world hooks ───────────── */
const env = { solid: () => false, open: () => true, los: () => true, toward: null };
/** Plug in world.js helpers: solid(x,z) true inside a wall, open(x,z) true if an enemy may stand there, los(a,b) clear line, toward(p) flow-field step {x,z}. */
export function bindWorld(w) {
  env.solid = w.solid || env.solid;
  env.open = w.open || env.open;
  env.los = w.los || env.los;
  env.toward = w.toward || null;
}

/* ───────────── Out: what a behaviour returns ───────────── */
/** vx,vz: desired velocity (m/s). face: yaw to look at (NaN = keep). turn: turn-rate override rad/s (0 = default). y: height offset (flyers, leaps, burrow).
    alpha: 0..1 fade (blink, burrow). setPos+px,pz: an absolute ground position this frame (leap arc, teleport, dive). tx,tz: a point a helper picked. */
export class Out {
  constructor() {
    this.reset();
  }
  reset() {
    this.vx = 0;
    this.vz = 0;
    this.face = NaN;
    this.y = 0;
    this.tx = 0;
    this.tz = 0;
    this.turn = 0;
    this.alpha = 1;
    this.setPos = false;
    this.px = 0;
    this.pz = 0;
    return this;
  }
  add(vx, vz, w = 1) {
    this.vx += vx * w;
    this.vz += vz * w;
    return this;
  }
}

/** Give an enemy steering state. */
export function init(a) {
  a.sd = {
    vx: 0,
    vz: 0,
    yaw: a.yaw || 0,
    sdir: rand() < 0.5 ? -1 : 1,
    sT: rr(1, 2.5),
    gx: 0,
    gz: 0,
    gT: 0,
    slot: 'none',
    phase: rand() * TAU,
    speed: 0,
  };
  return a;
}

/* ───────────── spatial hash ───────────── */
const HB = 512,
  HM = HB - 1;
/** Uniform-grid hash for dozens of agents. build(list) once a frame; near(x,z,r) fills hash.res[0..n) with list indices (may include extras: test distance). */
export class Hash {
  constructor(cell = 2.5, cap = 96) {
    this.c = cell;
    this.head = new Int32Array(HB);
    this.next = new Int32Array(cap);
    this.res = new Int32Array(cap);
    this.list = null;
    this.n = 0;
  }
  key(i, j) {
    return ((i * 73856093) ^ (j * 19349663)) & HM;
  }
  build(list) {
    const n = (this.n = min(list.length, this.next.length));
    const l = this.list || (this.list = []);
    l.length = n;
    for (let k = 0; k < n; k++) l[k] = list[k];
    this.head.fill(-1);
    for (let k = 0; k < n; k++) {
      const p = list[k].pos,
        h = this.key(Math.floor(p.x / this.c), Math.floor(p.z / this.c));
      this.next[k] = this.head[h];
      this.head[h] = k;
    }
  }
  near(x, z, r) {
    const c = this.c,
      i0 = Math.floor((x - r) / c),
      i1 = Math.floor((x + r) / c),
      j0 = Math.floor((z - r) / c),
      j1 = Math.floor((z + r) / c);
    let n = 0;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        for (let k = this.head[this.key(i, j)]; k >= 0 && n < this.res.length; k = this.next[k])
          this.res[n++] = k;
    return n;
  }
}

/** Soft repulsion from neighbours; adds to out.vx/vz. pad: extra gap (m) wanted between bodies; k: push speed at full overlap.
    Closer pairs push quadratically harder, so agents glide apart instead of jittering. Bosses barely get pushed. Returns number of pushers. */
export function separate(a, hash, out, pad = 0.7, k = 5.5, w = 1) {
  const p = a.pos,
    list = hash.list;
  let sx = 0,
    sz = 0,
    c = 0;
  const n = hash.near(p.x, p.z, a.r + 1.4 + pad);
  for (let q = 0; q < n; q++) {
    const o = list[hash.res[q]];
    if (!o || o === a || o.dead) continue;
    const dx = p.x - o.pos.x,
      dz = p.z - o.pos.z,
      want = a.r + o.r + pad,
      d2 = dx * dx + dz * dz;
    if (d2 >= want * want) continue;
    const d = Math.sqrt(d2);
    if (d < 1e-3) {
      const t = rand() * TAU;
      sx += sin(t);
      sz += cos(t);
      c++;
      continue;
    }
    const f = 1 - d / want,
      s = f * f * 3 * (o.boss ? 0.4 : 1);
    sx += (dx / d) * s;
    sz += (dz / d) * s;
    c++;
  }
  if (c) {
    out.vx += sx * k * w;
    out.vz += sz * k * w;
  }
  return c;
}

/* ───────────── slots around the hero ───────────── */
class Pool {
  constructor(n) {
    this.n = n;
    this.off = 0;
    this.who = new Array(n).fill(null);
    this.seen = new Float64Array(n);
  }
  ang(i) {
    return this.off + (i * TAU) / this.n;
  }
  idx(a) {
    for (let i = 0; i < this.n; i++) if (this.who[i] === a) return i;
    return -1;
  }
  free(i, t) {
    const w = this.who[i];
    return w === null || t - this.seen[i] > 0.35 || w.dead;
  }
  take(a, t, pref) {
    let best = -1,
      bd = 9;
    for (let i = 0; i < this.n; i++) {
      if (!this.free(i, t)) continue;
      const d = abs(angd(this.ang(i), pref));
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    if (best >= 0) {
      this.who[best] = a;
      this.seen[best] = t;
    }
    return best;
  }
  drop(a) {
    const i = this.idx(a);
    if (i >= 0) this.who[i] = null;
  }
  count(t) {
    let c = 0;
    for (let i = 0; i < this.n; i++) if (!this.free(i, t)) c++;
    return c;
  }
}

/** Attack slots. Only `melee` agents may be in melee range at once; the rest orbit on the wait ring; ranged agents spread over a ranged ring.
    new Slots({melee:3,wait:6,ranged:4,meleeR:2.4,waitR:7.5,rangedR:11,spin:.22}). Raise `melee` as waves go with setMelee(G.tokens).
    claim() returns the slot kind and writes the world point to go to into slots.tx / slots.tz. An agent that stops calling claim() loses its slot after .35 s. */
export class Slots {
  constructor(o = {}) {
    this.o = Object.assign(
      { melee: 3, wait: 6, ranged: 4, meleeR: 2.4, waitR: 7.5, spin: 0.22, rangedR: 11 },
      o,
    );
    this.M = new Pool(this.o.melee);
    this.W = new Pool(this.o.wait);
    this.R = new Pool(this.o.ranged);
    this.t = 0;
    this.px = 0;
    this.pz = 0;
    this.face = 0;
    this.tx = 0;
    this.tz = 0;
    this.base = rand() * TAU;
  }
  setMelee(n) {
    if (n === this.M.n) return;
    const P = new Pool(n);
    for (let i = 0; i < min(n, this.M.n); i++) {
      P.who[i] = this.M.who[i];
      P.seen[i] = this.M.seen[i];
    }
    this.M = P;
    this.o.melee = n;
  }
  begin(player, facing, dt) {
    this.t += dt;
    this.px = player.pos.x;
    this.pz = player.pos.z;
    this.face = facing;
    this.base = wrap(this.base + this.o.spin * dt);
    this.M.off = this.base;
    this.W.off = -this.base * 0.6 + 1;
    this.R.off = this.base * 0.5 + 0.6;
  }
  meleeCount() {
    return this.M.count(this.t);
  }
  holds(a) {
    return this.M.idx(a) >= 0;
  }
  release(a) {
    this.M.drop(a);
    this.W.drop(a);
    this.R.drop(a);
    if (a.sd) a.sd.slot = 'none';
  }
  _place(ang, r, safe) {
    let rad = r,
      an = ang;
    for (let k = 0; k < 6; k++) {
      const x = this.px + sin(an) * rad,
        z = this.pz + cos(an) * rad;
      if (env.open(x, z)) {
        this.tx = x;
        this.tz = z;
        return;
      }
      if (k % 2) rad = max(safe, rad * 0.8);
      else an += (k & 2 ? -1 : 1) * 0.5;
    }
    this.tx = this.px + sin(ang) * safe;
    this.tz = this.pz + cos(ang) * safe;
  }
  /** kind: 'wait' (wait ring only, never a melee slot) | 'melee' (close slot, else wait ring) | 'flank' (the melee slot nearest behind the hero) | 'range' (ranged ring at a.keep or rangedR) */
  claim(a, kind = 'melee') {
    const t = this.t,
      p = a.pos,
      bearing = atan2(p.x - this.px, p.z - this.pz),
      sd = a.sd,
      o = this.o;
    if (kind === 'range') {
      let i = this.R.idx(a);
      if (i < 0) i = this.R.take(a, t, bearing);
      if (i >= 0) {
        this.R.seen[i] = t;
        sd.slot = 'range';
        this._place(this.R.ang(i), a.keep || o.rangedR, 3);
        return 'range';
      }
    } else if (kind !== 'wait') {
      let i = this.M.idx(a);
      if (i < 0) i = this.M.take(a, t, kind === 'flank' ? this.face + Math.PI : bearing);
      if (i >= 0) {
        this.M.seen[i] = t;
        this.W.drop(a);
        sd.slot = 'melee';
        this._place(this.M.ang(i), o.meleeR, 1.4);
        return 'melee';
      }
    }
    let w = this.W.idx(a);
    if (w < 0) w = this.W.take(a, t, bearing);
    if (w >= 0) {
      this.W.seen[w] = t;
      sd.slot = 'wait';
      this._place(this.W.ang(w), o.waitR, 3);
      return 'wait';
    }
    sd.slot = 'none';
    this.tx = p.x;
    this.tz = p.z;
    return 'none';
  }
}

/* ───────────── basic behaviours → Out ───────────── */
/** Head to a point at speed spd. Returns distance left. w = blend weight. */
export function seek(a, x, z, spd, out, w = 1) {
  const dx = x - a.pos.x,
    dz = z - a.pos.z,
    d = hyp(dx, dz);
  if (d > 1e-4) {
    out.vx += (dx / d) * spd * w;
    out.vz += (dz / d) * spd * w;
  }
  return d;
}
/** seek that slows inside slowR so the agent settles on the point instead of orbiting it. */
export function arrive(a, x, z, spd, slowR, out, w = 1) {
  const dx = x - a.pos.x,
    dz = z - a.pos.z,
    d = hyp(dx, dz);
  if (d > 0.05) {
    const s = spd * min(1, d / slowR);
    out.vx += (dx / d) * s * w;
    out.vz += (dz / d) * s * w;
  }
  return d;
}
/** seek that uses the world flow field when the straight line is blocked (needs toward() bound). One los() ray per call. */
export function pathTo(a, x, z, spd, out, w = 1) {
  const p = a.pos;
  if (!env.toward || env.los(p, { x, z })) return seek(a, x, z, spd, out, w);
  const f = env.toward(p);
  out.vx += f.x * spd * w;
  out.vz += f.z * spd * w;
  return hyp(x - p.x, z - p.z);
}
/** Circle-strafe around point c at radius R. Direction flips every 1.4–3 s or when blocked. Tangential speed + radial correction. */
export function strafe(a, c, dt, R, spd, out, w = 1) {
  const sd = a.sd,
    p = a.pos;
  let dx = p.x - c.x,
    dz = p.z - c.z;
  const d = hyp(dx, dz) || 1;
  dx /= d;
  dz /= d;
  if ((sd.sT -= dt) <= 0) {
    sd.sT = rr(1.4, 3);
    if (rand() < 0.7) sd.sdir = -sd.sdir;
  }
  const tx = -dz * sd.sdir,
    tz = dx * sd.sdir;
  if (env.solid(p.x + tx * (a.r + 0.9), p.z + tz * (a.r + 0.9))) {
    sd.sdir = -sd.sdir;
    sd.sT = rr(1.4, 2.4);
  }
  const rad = clamp((R - d) * 1.4, -spd, spd);
  out.vx += (tx * spd * 0.9 + dx * rad) * w;
  out.vz += (tz * spd * 0.9 + dz * rad) * w;
  return d;
}
/** Orbit-and-wait: slower strafe. */
export const orbit = (a, c, dt, R, spd, out, w = 1) => strafe(a, c, dt, R, spd * 0.7, out, w);
/** Approach that ends behind the hero. Far away it heads for a point behind the hero's back, inside 4.5 m it commits. facing = hero facing yaw. Returns distance to the hero. */
export function flank(a, player, facing, spd, out, w = 1) {
  const p = a.pos,
    q = player.pos,
    d = hyp(q.x - p.x, q.z - p.z),
    back = facing + Math.PI,
    r = clamp(d * 0.55, 2.4, 7);
  if (d > 4.5) pathTo(a, q.x + sin(back) * r, q.z + cos(back) * r, spd, out, w);
  else seek(a, q.x, q.z, spd, out, w);
  return d;
}
/** Ranged spacing: hold a distance band [lo,hi] from the hero. Too close: back away (slides along walls), too far: close in, else strafe.
    Returns 'retreat' | 'approach' | 'strafe' (the caller may shoot in strafe or retreat). */
export function kite(a, player, dt, lo, hi, spd, out, w = 1) {
  const p = a.pos,
    q = player.pos,
    dx = p.x - q.x,
    dz = p.z - q.z,
    d = hyp(dx, dz) || 1,
    ux = dx / d,
    uz = dz / d,
    sd = a.sd;
  if (d < lo) {
    let vx = ux,
      vz = uz;
    const L = a.r + 1.3;
    if (env.solid(p.x + ux * L, p.z + uz * L)) {
      vx = -uz * sd.sdir + ux * 0.2;
      vz = ux * sd.sdir + uz * 0.2;
      if (env.solid(p.x + vx * L, p.z + vz * L)) {
        sd.sdir = -sd.sdir;
        vx = -uz * sd.sdir;
        vz = ux * sd.sdir;
      }
    }
    const s = spd * (1 + (0.35 * (lo - d)) / lo);
    out.vx += vx * s * w;
    out.vz += vz * s * w;
    return 'retreat';
  }
  if (d > hi) {
    pathTo(a, q.x, q.z, spd, out, w);
    return 'approach';
  }
  strafe(a, q, dt, (lo + hi) / 2, spd * 0.7, out, w);
  return 'strafe';
}
/** Stand still (turret, totem, mid-attack). */
export function hold(a, out) {
  out.vx = 0;
  out.vz = 0;
}
/** Turret: stand still and track the hero at turnRate rad/s. */
export function turret(a, target, out, turnRate = 2.2) {
  out.vx = 0;
  out.vz = 0;
  out.face = atan2(target.x - a.pos.x, target.z - a.pos.z);
  out.turn = turnRate;
}
/** Look at point t. */
export function faceTo(t, a, out) {
  out.face = atan2(t.x - a.pos.x, t.z - a.pos.z);
}
/** Healer/buffer: drift toward hurt allies but stay out of the hero's reach, preferring spots out of its sight. Re-picks the goal every ~0.9 s. allies = L.enemies.
    Returns distance to the goal. */
export function retreatHeal(a, player, allies, dt, spd, out, w = 1) {
  const sd = a.sd,
    p = a.pos,
    q = player.pos;
  if ((sd.gT -= dt) <= 0) {
    sd.gT = rr(0.7, 1.1);
    let cx = 0,
      cz = 0,
      n = 0;
    for (let i = 0; i < allies.length; i++) {
      const o = allies[i];
      if (o === a || o.dead || o.boss) continue;
      const g = o.hp < o.max * 0.8 ? 2 : 1;
      cx += o.pos.x * g;
      cz += o.pos.z * g;
      n += g;
    }
    if (n) {
      cx /= n;
      cz /= n;
    } else {
      cx = p.x;
      cz = p.z;
    }
    let bs = -1e9,
      bx = p.x,
      bz = p.z;
    for (let k = 0; k < 9; k++) {
      const an = rand() * TAU,
        dd = rr(2, 7),
        x = p.x + sin(an) * dd,
        z = p.z + cos(an) * dd;
      if (!env.open(x, z)) continue;
      const dp = hyp(x - q.x, z - q.z),
        s =
          min(dp, 13) -
          hyp(x - cx, z - cz) * 0.7 +
          (env.los({ x, z }, q) ? 0 : 4) -
          (dp < 5 ? 30 : 0);
      if (s > bs) {
        bs = s;
        bx = x;
        bz = z;
      }
    }
    sd.gx = bx;
    sd.gz = bz;
  }
  return arrive(a, sd.gx, sd.gz, spd, 1.5, out, w);
}

/* ───────────── predictive aim ───────────── */
/** Where to aim a projectile of speed `speed` fired from (sx,sz) so it meets a target at (tx,tz) moving (tvx,tvz). Writes out.tx/tz and out.face; returns flight time.
    Direct aim when there is no intercept. `cap` limits how far ahead we lead (s) so a good player can still dodge. */
export function leadAim(sx, sz, tx, tz, tvx, tvz, speed, out, cap = 0.9) {
  const dx = tx - sx,
    dz = tz - sz,
    a = tvx * tvx + tvz * tvz - speed * speed,
    b = 2 * (dx * tvx + dz * tvz),
    c = dx * dx + dz * dz;
  let t = hyp(dx, dz) / speed;
  if (abs(a) < 1e-6) {
    if (abs(b) > 1e-6) {
      const q = -c / b;
      if (q > 0) t = q;
    }
  } else {
    const D = b * b - 4 * a * c;
    if (D >= 0) {
      const s = Math.sqrt(D),
        t1 = (-b - s) / (2 * a),
        t2 = (-b + s) / (2 * a),
        m = min(t1 > 0 ? t1 : 1e9, t2 > 0 ? t2 : 1e9);
      if (m < 1e8) t = m;
    }
  }
  t = min(t, cap);
  out.tx = tx + tvx * t;
  out.tz = tz + tvz * t;
  out.face = atan2(out.tx - sx, out.tz - sz);
  return t;
}
/** Hero position `t` seconds ahead, kept on standable ground. Result in out.tx/tz. */
export function leadPoint(player, t, out) {
  let x = player.pos.x + player.vx * t,
    z = player.pos.z + player.vz * t;
  if (!env.open(x, z)) {
    x = player.pos.x + player.vx * t * 0.5;
    z = player.pos.z + player.vz * t * 0.5;
    if (!env.open(x, z)) {
      x = player.pos.x;
      z = player.pos.z;
    }
  }
  out.tx = x;
  out.tz = z;
}

/* ───────────── obstacles and spots ───────────── */
/** Whisker avoidance. Call after the other behaviours so it bends the final desired velocity: probes ahead; if blocked, rotates the velocity to the first free angle
    (alternating sides, starting with the agent's strafe side) and slows a little. Returns true if it bent. */
export function avoid(a, out, look = 1.1) {
  const vx = out.vx,
    vz = out.vz,
    s = hyp(vx, vz);
  if (s < 0.2) return false;
  const p = a.pos,
    L = a.r + look + s * 0.12,
    ux = vx / s,
    uz = vz / s;
  if (!env.solid(p.x + ux * L, p.z + uz * L) && !env.solid(p.x + ux * L * 0.5, p.z + uz * L * 0.5))
    return false;
  const sd = a.sd;
  for (let k = 1; k <= 5; k++)
    for (let g = 0; g < 2; g++) {
      const an = (g ? -1 : 1) * sd.sdir * k * 0.42,
        c = cos(an),
        n = sin(an),
        rx = ux * c - uz * n,
        rz = ux * n + uz * c;
      if (
        !env.solid(p.x + rx * L, p.z + rz * L) &&
        !env.solid(p.x + rx * L * 0.5, p.z + rz * L * 0.5)
      ) {
        out.vx = rx * s * (1 - k * 0.06);
        out.vz = rz * s * (1 - k * 0.06);
        return true;
      }
    }
  out.vx *= 0.3;
  out.vz *= 0.3;
  sd.sdir = -sd.sdir;
  return true;
}
/** Nearest standable point to (x,z) by spiral search. Writes out.tx/tz; false if none within maxR. */
export function nearestOpen(x, z, out, maxR = 6) {
  if (env.open(x, z)) {
    out.tx = x;
    out.tz = z;
    return true;
  }
  for (let r = 0.6; r <= maxR; r += 0.6) {
    const n = max(6, Math.round(r * 5));
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU,
        u = x + sin(an) * r,
        v = z + cos(an) * r;
      if (env.open(u, v)) {
        out.tx = u;
        out.tz = v;
        return true;
      }
    }
  }
  return false;
}
/** Pick a standable spot around (cx,cz) between minR and maxR. o: {ang,width (spread around ang, rad), minGap+hash (distance from other agents), losFrom (must see this point),
    hideFrom (must NOT see it), tries}. Writes out.tx/tz; true on success. For hop targets, totem placement, summon positions. */
export function pickSpot(cx, cz, minR, maxR, o, out) {
  const tries = o.tries || 14,
    w = o.width ?? TAU;
  for (let k = 0; k < tries; k++) {
    const an = o.ang === undefined ? rand() * TAU : o.ang + rr(-w / 2, w / 2),
      d = rr(minR, maxR),
      x = cx + sin(an) * d,
      z = cz + cos(an) * d;
    if (!env.open(x, z)) continue;
    if (o.losFrom && !env.los({ x, z }, o.losFrom)) continue;
    if (o.hideFrom && env.los({ x, z }, o.hideFrom)) continue;
    if (o.hash && o.minGap) {
      const h = o.hash,
        n = h.near(x, z, o.minGap);
      let ok = true;
      for (let q = 0; q < n && ok; q++) {
        const e = h.list[h.res[q]];
        if (!e.dead && hyp(e.pos.x - x, e.pos.z - z) < o.minGap) ok = false;
      }
      if (!ok) continue;
    }
    out.tx = x;
    out.tz = z;
    return true;
  }
  return false;
}
/** Blink destination: behind or beside the hero, standable, in the hero's line of sight, not on top of anyone. Writes out.tx/tz.
    o: {minR:2.8,maxR:5,behind:.7 (0..1 preference for the hero's back),hash}. facing = hero facing yaw. */
export function pickBlinkSpot(a, player, facing, out, o = {}) {
  const mn = o.minR ?? 2.8,
    mx = o.maxR ?? 5,
    bh = o.behind ?? 0.7,
    q = player.pos;
  for (let k = 0; k < 16; k++) {
    const side =
        rand() < bh
          ? facing + Math.PI + rr(-0.9, 0.9)
          : facing + (rand() < 0.5 ? 1 : -1) * rr(1.2, 2),
      d = rr(mn, mx),
      x = q.x + sin(side) * d,
      z = q.z + cos(side) * d;
    if (!env.open(x, z) || !env.los({ x, z }, q)) continue;
    if (o.hash) {
      const h = o.hash,
        n = h.near(x, z, 1.4);
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        const e = h.list[h.res[i]];
        if (e !== a && !e.dead && hyp(e.pos.x - x, e.pos.z - z) < 1.4) ok = false;
      }
      if (!ok) continue;
    }
    out.tx = x;
    out.tz = z;
    return true;
  }
  return nearestOpen(q.x + sin(facing + Math.PI) * mn, q.z + cos(facing + Math.PI) * mn, out, 4);
}

/* ───────────── stateful moves (one instance per enemy, reused) ───────────── */
/** Charge: straight-line rush. aim (tracks the hero at a limited turn rate, freezes `lock` s before the run) → run (cannot steer; accelerates) → over (overshoots, brakes)
    → stun (short) → done. A wall in the path ends the run in a long 'stun' with hitWall=true. vulnerable is true during over/stun (open for posture hits).
    o: {aim:.7, lock:.2, turn:3.2, speed:15, accel:45, max:14, over:2.5, brake:22, stun:1.3}. endPoint(out) = where the run ends if nothing blocks (for a lane telegraph). */
export class Charge {
  constructor() {
    this.ph = 'done';
    this.t = 0;
    this.dx = 0;
    this.dz = 1;
    this.sp = 0;
    this.go = 0;
    this.run = 0;
    this.hitWall = false;
    this.vulnerable = false;
    this.o = null;
    this.sx = 0;
    this.sz = 0;
  }
  start(a, player, o = {}) {
    this.o = Object.assign(
      {
        aim: 0.7,
        lock: 0.2,
        turn: 3.2,
        speed: 15,
        accel: 45,
        max: 14,
        over: 2.5,
        brake: 22,
        stun: 1.3,
      },
      o,
    );
    this.ph = 'aim';
    this.t = 0;
    this.sp = 0;
    this.run = 0;
    this.hitWall = false;
    this.vulnerable = false;
    this.dx = sin(a.sd.yaw);
    this.dz = cos(a.sd.yaw);
    return this;
  }
  endPoint(out) {
    out.tx = this.sx + this.dx * this.go;
    out.tz = this.sz + this.dz * this.go;
  }
  step(a, player, dt, out) {
    const o = this.o,
      sd = a.sd,
      p = a.pos;
    this.t += dt;
    if (this.ph === 'aim') {
      const want = atan2(player.pos.x - p.x, player.pos.z - p.z);
      if (this.t < o.aim - o.lock) sd.yaw += clamp(angd(sd.yaw, want), -o.turn * dt, o.turn * dt);
      out.face = sd.yaw;
      out.turn = o.turn;
      out.vx = 0;
      out.vz = 0;
      if (this.t >= o.aim) {
        this.dx = sin(sd.yaw);
        this.dz = cos(sd.yaw);
        this.go = min(o.max, hyp(player.pos.x - p.x, player.pos.z - p.z) + o.over);
        this.sx = p.x;
        this.sz = p.z;
        this.ph = 'run';
        this.t = 0;
      }
      return this.ph;
    }
    if (this.ph === 'run') {
      this.sp = min(o.speed, this.sp + o.accel * dt);
      const step = this.sp * dt,
        L = a.r + 0.35 + step;
      if (env.solid(p.x + this.dx * L, p.z + this.dz * L)) {
        this.ph = 'stun';
        this.t = 0;
        this.hitWall = true;
        this.vulnerable = true;
        this.sp = 0;
        out.vx = 0;
        out.vz = 0;
        out.face = sd.yaw;
        return this.ph;
      }
      this.run += step;
      out.vx = this.dx * this.sp;
      out.vz = this.dz * this.sp;
      out.face = sd.yaw;
      out.turn = 0;
      if (this.run >= this.go) {
        this.ph = 'over';
        this.t = 0;
        this.vulnerable = true;
      }
      return this.ph;
    }
    if (this.ph === 'over') {
      this.sp = max(0, this.sp - o.brake * dt);
      if (
        env.solid(
          p.x + this.dx * (a.r + 0.35 + this.sp * dt),
          p.z + this.dz * (a.r + 0.35 + this.sp * dt),
        )
      )
        this.sp = 0;
      out.vx = this.dx * this.sp;
      out.vz = this.dz * this.sp;
      out.face = sd.yaw;
      out.turn = 0;
      if (this.sp <= 0.3) {
        this.ph = 'stun';
        this.t = 0;
      }
      return this.ph;
    }
    if (this.ph === 'stun') {
      out.vx = 0;
      out.vz = 0;
      out.face = sd.yaw;
      out.turn = 0;
      if (this.t >= (this.hitWall ? o.stun : o.stun * 0.35)) {
        this.ph = 'done';
        this.vulnerable = false;
      }
      return this.ph;
    }
    return this.ph;
  }
}

/** Leap: crouch (landing spot tracks the hero until `lock` s before takeoff) → air (parabola) → land (recover) → done.
    (lx,lz) is the landing point, valid all the time, for the marker. In 'air' out.setPos=true with out.px/pz the exact ground point and out.y the height;
    out.vx/vz is the matching velocity if you prefer physics. this.landed is true on the landing frame (spawn the shockwave).
    o: {wind:.8, lock:.3, time:.85, h:4.5, maxR:15, rec:.5, lead:.35} */
export class Leap {
  constructor() {
    this.ph = 'done';
    this.t = 0;
    this.sx = 0;
    this.sz = 0;
    this.lx = 0;
    this.lz = 0;
    this.o = null;
    this.k = 0;
    this.landed = false;
    this.tmp = new Out();
  }
  start(a, player, o = {}) {
    this.o = Object.assign(
      { wind: 0.8, lock: 0.3, time: 0.85, h: 4.5, maxR: 15, rec: 0.5, lead: 0.35 },
      o,
    );
    this.ph = 'crouch';
    this.t = 0;
    this.k = 0;
    this.landed = false;
    this.sx = a.pos.x;
    this.sz = a.pos.z;
    this._aim(player);
    return this;
  }
  _aim(player) {
    const t = this.tmp,
      o = this.o;
    leadPoint(player, o.lead, t);
    let x = t.tx,
      z = t.tz;
    const dx = x - this.sx,
      dz = z - this.sz,
      d = hyp(dx, dz);
    if (d > o.maxR) {
      x = this.sx + (dx / d) * o.maxR;
      z = this.sz + (dz / d) * o.maxR;
    }
    if (nearestOpen(x, z, t, 5)) {
      x = t.tx;
      z = t.tz;
    }
    this.lx = x;
    this.lz = z;
  }
  step(a, player, dt, out) {
    const o = this.o;
    this.t += dt;
    this.landed = false;
    if (this.ph === 'crouch') {
      if (this.t < o.wind - o.lock) this._aim(player);
      out.vx = 0;
      out.vz = 0;
      out.face = atan2(this.lx - this.sx, this.lz - this.sz);
      out.turn = 9;
      out.y = -0.25 * min(1, this.t / o.wind);
      if (this.t >= o.wind) {
        this.ph = 'air';
        this.t = 0;
      }
      return this.ph;
    }
    if (this.ph === 'air') {
      const k = (this.k = min(1, this.t / o.time));
      out.setPos = true;
      out.px = this.sx + (this.lx - this.sx) * k;
      out.pz = this.sz + (this.lz - this.sz) * k;
      out.y = 4 * o.h * k * (1 - k);
      out.vx = (this.lx - this.sx) / o.time;
      out.vz = (this.lz - this.sz) / o.time;
      out.face = atan2(this.lx - this.sx, this.lz - this.sz);
      out.turn = 0;
      if (k >= 1) {
        this.ph = 'land';
        this.t = 0;
        this.landed = true;
        out.vx = 0;
        out.vz = 0;
        out.y = 0;
      }
      return this.ph;
    }
    if (this.ph === 'land') {
      out.vx = 0;
      out.vz = 0;
      out.y = 0;
      if (this.t >= o.rec) this.ph = 'done';
      return this.ph;
    }
    return this.ph;
  }
}

/** Blink: out (fade, flash) → gone (invisible, untargetable) → in (fades in at the new spot) → done. The spot is chosen when 'gone' begins, so it uses where the hero is NOW.
    out.alpha is the value for the material; this.teleported is true on the one frame to jump to out.px/out.pz. untargetable is true while 'gone'.
    o: {out:.22, gone:.35, in:.2, minR:2.8, maxR:5, behind:.7}. step(a,player,heroFacing,hash,dt,out) */
export class Blink {
  constructor() {
    this.ph = 'done';
    this.t = 0;
    this.o = null;
    this.teleported = false;
    this.tmp = new Out();
    this.untargetable = false;
  }
  start(a, o = {}) {
    this.o = Object.assign({ out: 0.22, gone: 0.35, in: 0.2, minR: 2.8, maxR: 5, behind: 0.7 }, o);
    this.ph = 'out';
    this.t = 0;
    this.teleported = false;
    this.untargetable = false;
    return this;
  }
  step(a, player, facing, hash, dt, out) {
    const o = this.o;
    this.t += dt;
    this.teleported = false;
    out.vx = 0;
    out.vz = 0;
    const f = atan2(player.pos.x - a.pos.x, player.pos.z - a.pos.z);
    if (this.ph === 'out') {
      out.alpha = 1 - min(1, this.t / o.out);
      if (this.t >= o.out) {
        this.ph = 'gone';
        this.t = 0;
        this.untargetable = true;
        pickBlinkSpot(a, player, facing, this.tmp, {
          minR: o.minR,
          maxR: o.maxR,
          behind: o.behind,
          hash,
        });
        out.setPos = true;
        out.px = this.tmp.tx;
        out.pz = this.tmp.tz;
        this.teleported = true;
        out.alpha = 0;
      }
      return this.ph;
    }
    if (this.ph === 'gone') {
      out.alpha = 0;
      out.face = f;
      if (this.t >= o.gone) {
        this.ph = 'in';
        this.t = 0;
        this.untargetable = false;
      }
      return this.ph;
    }
    if (this.ph === 'in') {
      out.alpha = min(1, this.t / o.in);
      out.face = f;
      out.turn = 14;
      if (this.t >= o.in) this.ph = 'done';
      return this.ph;
    }
    out.alpha = 1;
    return this.ph;
  }
}

/** Burrow: dive → travel underground (dust trail via onDust(x,z)) → mark (emerge spot locked and shown; the hero can step away) → up (this.burst true that frame) → done.
    o: {dive:.45, speed:9, emergeR:3.2, mark:.9, lead:.5, maxT:3.5, rest:.7, dust:.07}. this.mx/mz = marker (valid from 'mark'). this.hidden is true while underground (untargetable).
    out.y is -1.6 underground, out.alpha 0 when hidden; on the burst frame out.setPos with out.px/pz = the marker. */
export class Burrow {
  constructor() {
    this.ph = 'done';
    this.t = 0;
    this.o = null;
    this.mx = 0;
    this.mz = 0;
    this.burst = false;
    this.hidden = false;
    this.dT = 0;
    this.onDust = null;
    this.tmp = new Out();
  }
  start(a, o = {}) {
    this.o = Object.assign(
      {
        dive: 0.45,
        speed: 9,
        emergeR: 3.2,
        mark: 0.9,
        lead: 0.5,
        maxT: 3.5,
        rest: 0.7,
        dust: 0.07,
      },
      o,
    );
    this.ph = 'dive';
    this.t = 0;
    this.hidden = false;
    this.burst = false;
    this.dT = 0;
    return this;
  }
  step(a, player, dt, out) {
    const o = this.o,
      p = a.pos;
    this.t += dt;
    this.burst = false;
    out.vx = 0;
    out.vz = 0;
    if (this.ph === 'dive') {
      out.y = -min(1, this.t / o.dive) * 1.6;
      out.alpha = max(0, 1 - this.t / o.dive);
      if (this.t >= o.dive) {
        this.ph = 'travel';
        this.t = 0;
        this.hidden = true;
      }
      return this.ph;
    }
    if (this.ph === 'travel') {
      out.y = -1.6;
      out.alpha = 0;
      leadPoint(player, o.lead, this.tmp);
      const d = hyp(this.tmp.tx - p.x, this.tmp.tz - p.z),
        s = o.speed * (d > 10 ? 1.25 : 1);
      if (d > 0.1) {
        out.vx = ((this.tmp.tx - p.x) / d) * s;
        out.vz = ((this.tmp.tz - p.z) / d) * s;
      }
      out.face = atan2(this.tmp.tx - p.x, this.tmp.tz - p.z);
      if (this.onDust && (this.dT -= dt) <= 0) {
        this.dT = o.dust;
        this.onDust(p.x, p.z);
      }
      if (d < o.emergeR || this.t > o.maxT) {
        this.ph = 'mark';
        this.t = 0;
        leadPoint(player, o.mark * 0.7, this.tmp);
        if (!nearestOpen(this.tmp.tx, this.tmp.tz, this.tmp, 4)) {
          this.tmp.tx = player.pos.x;
          this.tmp.tz = player.pos.z;
        }
        this.mx = this.tmp.tx;
        this.mz = this.tmp.tz;
      }
      return this.ph;
    }
    if (this.ph === 'mark') {
      out.y = -1.6;
      out.alpha = 0;
      const d = hyp(this.mx - p.x, this.mz - p.z);
      if (d > 0.1) {
        const s = min(o.speed, d / max(0.1, o.mark - this.t));
        out.vx = ((this.mx - p.x) / d) * s;
        out.vz = ((this.mz - p.z) / d) * s;
      }
      if (this.onDust && (this.dT -= dt) <= 0) {
        this.dT = o.dust * 1.5;
        this.onDust(p.x, p.z);
      }
      if (this.t >= o.mark) {
        this.ph = 'up';
        this.t = 0;
        this.burst = true;
        this.hidden = false;
        out.setPos = true;
        out.px = this.mx;
        out.pz = this.mz;
        out.y = 0;
        out.alpha = 1;
      }
      return this.ph;
    }
    if (this.ph === 'up') {
      out.y = 0;
      out.alpha = 1;
      if (this.t >= o.rest) this.ph = 'done';
      return this.ph;
    }
    return this.ph;
  }
}

/** Swoop (flyers): orbit the hero at height → dive() along a locked curve through the hero's predicted position → climb back out to orbit.
    Call dive(a,player) only when your token allows; it returns false unless currently orbiting. this.hot is true during the damage window of the dive.
    out.y is the height; in 'dive' out.setPos with out.px/pz is the exact point. Give each flyer its own sd.phase (init does) so they spread around the ring.
    config({R:5.5,h:3.2,w:1.5 (orbit rad/s),dive:.55,through:3,climb:1.2,speed:14,bob:.35}) */
export class Swoop {
  constructor() {
    this.ph = 'orbit';
    this.t = 0;
    this.o = { R: 5.5, h: 3.2, w: 1.5, dive: 0.55, through: 3, climb: 1.2, speed: 14, bob: 0.35 };
    this.ax = 0;
    this.az = 0;
    this.ex = 0;
    this.ez = 0;
    this.bx = 0;
    this.bz = 0;
    this.k = 0;
    this.hot = false;
    this.tmp = new Out();
    this.y0 = 0;
    this.yy = 0;
    this.dir = 1;
    this.dur = 1;
  }
  config(o) {
    Object.assign(this.o, o);
    return this;
  }
  dive(a, player) {
    if (this.ph !== 'orbit') return false;
    const o = this.o,
      t = this.tmp,
      p = a.pos;
    leadPoint(player, o.dive * 0.8, t);
    const dx = t.tx - p.x,
      dz = t.tz - p.z,
      d = hyp(dx, dz) || 1;
    this.ax = p.x;
    this.az = p.z;
    this.ex = t.tx;
    this.ez = t.tz;
    this.bx = t.tx + (dx / d) * o.through;
    this.bz = t.tz + (dz / d) * o.through;
    this.y0 = this.yy;
    this.dur = max(0.3, d / o.speed + o.dive * 0.4);
    this.ph = 'dive';
    this.t = 0;
    this.k = 0;
    return true;
  }
  step(a, player, dt, out) {
    const o = this.o,
      sd = a.sd,
      p = a.pos,
      q = player.pos;
    this.t += dt;
    this.hot = false;
    if (this.ph === 'orbit' || this.ph === 'climb') {
      const cl = this.ph === 'climb';
      sd.phase += o.w * this.dir * dt * (cl ? 0.6 : 1);
      const R = o.R * (cl ? 1.25 : 1),
        gx = q.x + sin(sd.phase) * R,
        gz = q.z + cos(sd.phase) * R,
        d = hyp(gx - p.x, gz - p.z),
        s = min(o.speed * 0.7, d * 3 + 1.5);
      if (d > 0.05) {
        out.vx = ((gx - p.x) / d) * s;
        out.vz = ((gz - p.z) / d) * s;
      }
      this.yy +=
        (o.h + sin(this.t * 3 + sd.phase * 2) * o.bob - this.yy) * min(1, dt * (cl ? 2.2 : 4));
      out.y = this.yy;
      out.face = atan2(q.x - p.x, q.z - p.z);
      if (cl && this.t > o.climb) this.ph = 'orbit';
      return this.ph;
    }
    if (this.ph === 'dive') {
      const k = (this.k = min(1, this.t / this.dur)),
        e = k * k * 0.5 + k * 0.5,
        u = 1 - e, // slow start is the tell, fast finish is the hit
        x = u * u * this.ax + 2 * u * e * this.ex + e * e * this.bx,
        z = u * u * this.az + 2 * u * e * this.ez + e * e * this.bz;
      out.setPos = true;
      out.px = x;
      out.pz = z;
      out.vx = (x - p.x) / max(dt, 1e-3);
      out.vz = (z - p.z) / max(dt, 1e-3);
      this.yy = out.y = this.y0 * (1 - e) + 0.6 * e;
      out.face = atan2(out.vx, out.vz);
      out.turn = 0;
      this.hot = k > 0.55 && k < 0.95;
      if (k >= 1) {
        this.ph = 'climb';
        this.t = 0;
        this.dir = -this.dir;
        sd.phase = atan2(p.x - q.x, p.z - q.z);
      }
      return this.ph;
    }
    return this.ph;
  }
}

/* ───────────── combining ───────────── */
/** out.v = out.v*(1-w) + (vx,vz)*w. For crossfading behaviours. */
export function blend(out, vx, vz, w) {
  out.vx = out.vx * (1 - w) + vx * w;
  out.vz = out.vz * (1 - w) + vz * w;
}
/** Last step: acceleration-limited velocity toward out.vx/vz, speed clamp, turn-rate limited yaw.
    Results in a.sd.vx, a.sd.vz, a.sd.yaw, a.sd.speed (rig.js gaits read sd.speed and sd.yaw). o: {accel:30, maxSpeed:inf, turn:9 rad/s (out.turn overrides when > 0)}.
    If out.setPos is set, the caller moves the body to out.px,out.pz (and sd.vx/vz are the raw move velocity). */
export function finalize(a, out, dt, o) {
  const sd = a.sd,
    ac = (o && o.accel) || 30,
    ms = (o && o.maxSpeed) || 1e9;
  let tx = out.vx,
    tz = out.vz;
  const s = hyp(tx, tz);
  if (s > ms) {
    tx *= ms / s;
    tz *= ms / s;
  }
  let dx = tx - sd.vx,
    dz = tz - sd.vz;
  const dl = hyp(dx, dz),
    lim = ac * dt;
  if (dl > lim) {
    dx *= lim / dl;
    dz *= lim / dl;
  }
  sd.vx += dx;
  sd.vz += dz;
  sd.speed = hyp(sd.vx, sd.vz);
  let f = out.face;
  if (f !== f) f = sd.speed > 0.6 ? atan2(sd.vx, sd.vz) : sd.yaw;
  const tr = out.turn > 0 ? out.turn : (o && o.turn) || 9;
  sd.yaw = wrap(sd.yaw + clamp(angd(sd.yaw, f), -tr * dt, tr * dt));
  if (out.setPos) {
    sd.vx = out.vx;
    sd.vz = out.vz;
    sd.speed = hyp(sd.vx, sd.vz);
  }
}
