// The hero's movement on an open stage: he follows the height map itself (map.js), not a collider, so his feet never bounce.
// Speeding up and stopping, slopes, falling off edges, late and early jumps, steering in the air, and the slide.
// player.js calls these through G.stage while a stage is on, and is unchanged everywhere else.
import { P, G } from '../core/state.js';
import { V, TAU, angd } from '../core/core.js';
import { puff, sfx } from '../effects/fx.js';
import { kick } from '../animation/models.js';
import { TUNE } from '../player/tune.js';
import { STEEP, SEA, BASE } from './map.js';
import { WALK } from './walkTune.js';

const MID = 0.95, // from the hero's feet to the middle of his body
  g = { x: 0, z: 0 };
let m = null, // the map
  gone = 9, // seconds since he walked off an edge
  want = 0, // a jump pressed too early waits this long
  safeT = 0;
export const stats = { falls: 0, fast: 0, far: 0, slid: 0 };
let from = null;

export function useMap(map) {
  m = map;
  gone = 9;
  want = 0;
  from = null;
  P.slide = 0;
  Object.assign(stats, { falls: 0, fast: 0, far: 0, slid: 0 });
}
const feet = () => P.body.translation().y - MID,
  free = () => P.st === 'idle' || (P.act?.cancel && P.t > P.act.cancel);

export function jump() {
  if (G.mode !== 'play' || P.st === 'dead' || P.fall > 0) return;
  const p = P.body.translation();
  if ((P.air && gone > WALK.late) || !free() || P.sta <= 2) {
    want = WALK.early;
    return;
  }
  want = 0;
  gone = 9;
  P.sta -= 8;
  P.staD = 0.45;
  if (P.act) {
    P.act.end?.();
    P.act = null;
  }
  P.st = 'idle';
  P.buf = null;
  const s = Math.hypot(P.mvx || 0, P.mvz || 0);
  P.leap = s > 2 ? V(P.mvx, 0, P.mvz).multiplyScalar(WALK.leap) : null;
  if (P.leap) P.leap.y = 0;
  P.air = true;
  P.airT = 0;
  P.grab = false;
  P.slide = 0;
  from = { x: p.x, z: p.z };
  P.body.setLinvel({ x: P.leap?.x || 0, y: TUNE.jump, z: P.leap?.z || 0 }, true);
  sfx.roll();
  puff(8, p.x, 0.15, p.z, 0xcdb58a, { spd: 2.4, up: 1, size: 0.6, power: 0.4 });
}

/** walking, sprinting, sliding or flying: the velocity he should have. i is the stick, spd his walking speed */
export function run(dt, i, spd, face) {
  const has = i.lengthSq() > 0.01,
    held = !!P.holdRoll?.(),
    vx = P.mvx || 0,
    vz = P.mvz || 0,
    now = Math.hypot(vx, vz);
  if (P.air) {
    // keep the speed he left the ground with; the stick bends it, but cannot turn it round at once
    const l = P.leap || (P.leap = V(vx, 0, vz));
    if (has) {
      const top = Math.max(l.length(), spd * 0.75),
        dx = i.x * top - l.x,
        dz = i.z * top - l.z,
        d = Math.hypot(dx, dz) || 1,
        k = Math.min(1, (WALK.air * dt) / d);
      l.x += dx * k;
      l.z += dz * k;
    }
    const to = l.lengthSq() > 4 ? Math.atan2(l.x, l.z) : face;
    P.yaw += angd(P.yaw, to) * (1 - Math.exp(-14 * dt));
    return [l.x, l.z];
  }
  m.slope(P.pos.x, P.pos.z, g);
  const flat = Math.hypot(g.x, g.z) >= STEEP ? 0 : 1; // the face of a ledge is not a slope to run on
  P.sprint = held && has && P.sta > 1 && (P.sprint || !!P.slide);
  if (P.sprint) {
    // the way he is going, bent towards the stick
    let a = now > 1 ? Math.atan2(vx, vz) : Math.atan2(i.x, i.z);
    const turn = angd(a, Math.atan2(i.x, i.z)),
      fall = -(Math.sin(a) * g.x + Math.cos(a) * g.z) * flat; // how steeply the ground drops ahead of him
    const top = spd * WALK.slideMax;
    if (!P.slide && fall > WALK.slideFrom && now > spd * 0.8) {
      P.slide = Math.max(now, spd);
      sfx.roll();
    }
    if (P.slide) {
      const pull =
        fall > 0.06 ? 22 * WALK.slidePull * fall - WALK.slideDrag : fall * 22 - WALK.slideFlat;
      P.slide = Math.min(top, P.slide + pull * dt);
      if (Math.abs(turn) > 2 || P.slide < spd * TUNE.sprint * (fall > 0.06 ? 0.6 : 1)) P.slide = 0;
      else {
        a += Math.max(-WALK.slideTurn * dt, Math.min(WALK.slideTurn * dt, turn));
        P.yaw += angd(P.yaw, a) * (1 - Math.exp(-12 * dt));
        stats.fast = Math.max(stats.fast, P.slide);
        stats.slid += P.slide * dt;
        if (Math.random() < dt * 34)
          puff(2, P.pos.x - Math.sin(a) * 0.4, 0.15, P.pos.z - Math.cos(a) * 0.4, 0xcdb58a, {
            spd: 1.6,
            up: 1.6,
            size: 0.7,
            life: 0.5,
            power: 0.45,
          });
        return [Math.sin(a) * P.slide, Math.cos(a) * P.slide];
      }
    }
    P.sta -= TUNE.sprintSta * dt;
    P.staD = 0.35;
  } else P.slide = 0;
  let s = spd * (P.sprint ? TUNE.sprint : 1);
  if (has) {
    const rise = (i.x * g.x + i.z * g.z) * flat;
    s *= rise > 0 ? 1 - WALK.up * rise : 1 - WALK.down * rise;
  }
  P.yaw += angd(P.yaw, P.sprint ? Math.atan2(i.x, i.z) : face) * (1 - Math.exp(-TUNE.turn * dt));
  const dx = i.x * s - vx,
    dz = i.z * s - vz,
    d = Math.hypot(dx, dz),
    k = (has ? WALK.accel : WALK.decel) * dt;
  return d <= k ? [i.x * s, i.z * s] : [vx + (dx * k) / d, vz + (dz * k) / d];
}

/** puts a velocity on his body: held to the ground, stopped by cliffs, falling where the ground ends */
export function move(dt, vx, vz, f) {
  const p = P.body.translation(),
    y = feet();
  gone += dt;
  if ((want -= dt) > 0 && !P.air && free()) jump();
  if (P.air && P.st === 'roll') {
    // a roll in the air is not a second jump
    const s = Math.hypot(vx, vz),
      top = Math.max(7, P.leap?.length() || 0);
    if (s > top) ((vx *= top / s), (vz *= top / s));
  }
  // cliffs: take away the part of the movement that goes into one
  for (let n = 0; n < 3; n++) {
    const s = Math.hypot(vx, vz);
    if (s < 0.01) break;
    const x = p.x + (vx / s) * 0.45,
      z = p.z + (vz / s) * 0.45,
      up = m.slope(x, z, g);
    if (up < STEEP || m.ground(x, z) < y + 0.28) break;
    const into = (vx * g.x + vz * g.z) / (up * up);
    if (into <= 0) break;
    vx -= g.x * into * 1.02;
    vz -= g.z * into * 1.02;
    if (n === 2) vx = vz = 0;
  }
  // on the face of a ledge: slip off it
  if (
    m.slope(p.x, p.z, g) >= STEEP &&
    !(P.air && P.body.linvel().y > 0) &&
    y < m.ground(p.x, p.z) + 0.3
  ) {
    const l = Math.hypot(g.x, g.z);
    vx -= (g.x / l) * 4;
    vz -= (g.z / l) * 4;
  }
  const next = m.ground(p.x + vx * dt, p.z + vz * dt),
    speed = Math.hypot(vx, vz);
  let vy = P.body.linvel().y;
  // just short of an edge on the way down: he scrambles up it, once a jump
  if (P.air && vy < 0 && !P.grab && speed > 2) {
    const x = p.x + (vx / speed) * 1.2,
      z = p.z + (vz / speed) * 1.2,
      over = m.ground(x, z) - y;
    if (over > 0 && over < 0.7 && m.slope(x, z, g) < STEEP) {
      P.grab = true;
      vy = 5.5;
    }
  }
  if (P.air) {
    P.airT += dt;
    if (y + vy * dt <= next + 0.02 && (vy <= 0.5 || y < next - 0.05)) {
      const hard = vy < -13;
      P.air = false;
      if (from && P.leap) stats.far = Math.max(stats.far, Math.hypot(p.x - from.x, p.z - from.z));
      from = null;
      kick(f, 'sq', P.leap ? -3.4 : -2.6);
      kick(f, 'pit', P.leap ? 3 : 1.5);
      P.leap = null;
      if (P.holdRoll?.()) P.sprint = true; // holding roll as he lands goes on running, or sliding
      puff(hard ? 18 : 10, p.x, 0.12, p.z, 0xcdb58a, { spd: 3, up: 0.8, size: 0.7, power: 0.4 });
      sfx.step?.();
    }
  } else if (next < y - WALK.drop - speed * dt * STEEP) {
    P.air = true;
    P.airT = 0;
    P.grab = false;
    P.leap = V(vx, 0, vz);
    from = { x: p.x, z: p.z };
    P.slide = 0;
    gone = 0;
    vy = 0;
  }
  if (!P.air) {
    // straight onto the ground, whatever the physics step adds for gravity
    vy = Math.max(-40, Math.min(24, (next - y) / dt)) + TUNE.gravity * dt;
    if ((safeT -= dt) <= 0 && m.slope(p.x, p.z, g) < 0.6 && firm(p.x, p.z)) {
      safeT = 0.2;
      P.safe = { x: p.x, z: p.z };
    }
  }
  P.body.setLinvel({ x: vx, y: vy, z: vz }, true);
}
const firm = (x, z) =>
  [0, 1, 2, 3].every((k) =>
    m.land(x + Math.sin((k * TAU) / 4) * 1.6, z + Math.cos((k * TAU) / 4) * 1.6),
  );
/** has he fallen into the sea? */
export function sunk() {
  if (feet() > SEA + 1) return false;
  stats.falls++;
  P.air = false;
  P.leap = null;
  P.slide = 0;
  P.mvx = P.mvz = 0;
  puff(30, P.pos.x, SEA + 0.4, P.pos.z, 0xbfe0ea, { spd: 4, up: 6, size: 1, grav: 9, spread: 0.6 });
  return true;
}

/* ── the camera ── */
let cy = null;
export const resetView = () => (cy = null);
/** lifts the usual view onto the ground he stands on, and over any hill between them */
export function view(dt, cp, ct) {
  const y = P.fall > 0 ? cy : Math.max(P.pos.y, BASE - 3); // a fall into the sea is watched from above
  if (cy === null) cy = y;
  // small steps and hops do not move the camera; a fall or a climb does
  const d = y - cy,
    slack = P.air ? 1.4 : 0.15;
  if (Math.abs(d) > slack) cy += (d - Math.sign(d) * slack) * (1 - Math.exp(-7 * dt));
  cp.y += cy;
  ct.y += cy;
  let up = 0;
  for (const k of [0.35, 0.6, 0.8, 1, 1.15]) {
    const x = ct.x + (cp.x - ct.x) * k,
      z = ct.z + (cp.z - ct.z) * k,
      h = ct.y + (cp.y - ct.y) * k;
    up = Math.max(up, (m.ground(x, z) + 1.6 - h) / k);
  }
  cp.y += Math.min(up, 14);
}
