// Quick blows: lightning, shockwave, meteor, spin slash, and the tornado. The outer edge is always the radius asked for,
// because it shows the area that is hit. Flat pieces lie under 0.045 so that enemy warning shapes are drawn over them.
import { TAU } from '../../core/core.js';
import { puff, sparks } from '../../effects/fx.js';
import {
  effect,
  start,
  put,
  limb,
  tint,
  passed,
  floor,
  at,
  out,
  inn,
  back,
  mix,
  lay,
  LOW,
  chips,
} from './engine.js';
import { BALL, PUFF, RIDGE, ROCK, FLAME, SWEEP, SWEEP_GHOST, LEAF, BOLT, disc } from './shapes.js';

const { sin, cos, max, min } = Math;

/* ───────── 2. tornado ───────── */
const BANDS = 7;
const tornado = effect(
  'tornado',
  4,
  (s, t, k, dt) => {
    const { dir, speed, dur } = s.v,
      p = s.root.position,
      end = min(0.5, dur * 0.25);
    if (dir) {
      p.x += dir.x * speed * dt;
      p.z += dir.z * speed * dt;
      p.y = mix(p.y, floor(p.x, p.z), min(1, dt * 12));
      s.root.updateMatrixWorld();
    }
    for (let i = 0; i < BANDS; i++) {
      const born = back(at(t, i * 0.045, 0.22), 2.4),
        gone = at(t, dur - end + (BANDS - 1 - i) * 0.03, end * 0.6), // unwinds from the top
        r = (0.34 + i * 0.2 + 0.05 * sin(t * 9 + i)) * born * (1 + 0.7 * gone),
        lag = t * 4.6 - i * 0.55,
        sway = 0.05 + i * 0.035;
      if (gone >= 1) continue;
      put(
        i % 2 ? SWEEP : SWEEP_GHOST,
        sin(lag) * sway - (dir ? dir.x * i * 0.03 : 0),
        0.16 + i * 0.42 * min(1, born) + 0.05 * sin(t * 12 + i * 2) + gone * 0.5,
        cos(lag) * sway,
        0.12 * sin(lag * 1.3),
        t * (13 - i * 0.9) + i * 2.1,
        0.12 * cos(lag),
        r,
        (1.9 + i * 0.25) * (1 - gone),
        r,
        i % 2 ? 0xd9f2ea : 0x9fd3cb,
        0.25,
        i % 2 ? 1 : 0.8,
      );
    }
    const live = min(at(t, 0.1, 0.2), 1 - at(t, dur - end, end));
    for (let i = 0; i < 7; i++) {
      const h = (s.r[i] + t * (0.45 + 0.2 * s.r[i + 7])) % 1,
        a = t * (8 - h * 3) + i * 0.9,
        r = 0.5 + h * 1.35 + (1 - live) * 1.2,
        w = 0.17 * live * min(1, 5 * (1 - h));
      put(
        LEAF,
        cos(a) * r,
        0.2 + h * 2.9,
        sin(a) * r,
        t * 9 + i,
        -a,
        t * 6,
        w,
        w,
        w,
        i % 2 ? 0x7fc46a : 0xd8b04a,
      );
    }
    for (let i = 0; i < 6; i++) {
      const c = (t * 1.8 + i / 6) % 1,
        a = i * 1.05 + t * 5,
        w = 0.32 * sin(c * Math.PI) * live;
      put(
        PUFF,
        cos(a) * (0.35 + c * 0.8),
        0.12,
        sin(a) * (0.35 + c * 0.8),
        0,
        a,
        0,
        w,
        w * 0.7,
        w,
        0xe6dcc4,
        0.1,
        0.65,
      );
    }
    if (passed(s, dur - end))
      puff(8, p.x, p.y + 1, p.z, 0xcfe8e0, { spd: 3, up: 1, size: 0.35, power: 0.5 });
  },
  { randoms: 14 },
);
export function spawnTornado(scene, pos, dur = 2.8, moveDir = null, speed = 2.5) {
  const s = lay(tornado, scene, dur, pos);
  s.v.dir = moveDir && { x: moveDir.x, z: moveDir.z };
  s.v.speed = speed;
  s.v.dur = dur;
  return s.root;
}

/* ───────── 8. lightning ───────── */
const SKY = 11,
  JOINTS = 7;
const lightning = effect(
  'lightning',
  10,
  (s, t, k) => {
    const dur = s.v.dur,
      p = s.root.position,
      blink = Math.floor(t / 0.055), // the bolt jumps to a new path
      on = at(t, dur * 0.12, dur * 0.42),
      w = (t < 0.03 ? 0.05 : 0.17 * (1 - on)) * (blink % 2 ? 0.7 : 1),
      jag = (i, n) => (i === 0 ? 0 : (s.r[(i * 2 + n + blink * 5) % 24] - 0.5) * (0.7 + i * 0.16));
    if (on < 1)
      for (let i = 0; i < JOINTS; i++) {
        const y0 = (SKY * i) / JOINTS,
          y1 = (SKY * (i + 1)) / JOINTS + 0.05,
          x0 = jag(i, 0),
          z0 = jag(i, 1);
        limb(BOLT, x0, y0, z0, jag(i + 1, 0), y1, jag(i + 1, 1), w * (1 + i * 0.05), 0xfff6b8, 1.5);
        if (i === 2 || i === 4) {
          const a = s.r[i + blink] * TAU;
          limb(
            BOLT,
            x0,
            y0,
            z0,
            x0 + cos(a) * 0.9,
            y0 - 0.8,
            z0 + sin(a) * 0.9,
            w * 0.5,
            0x9fe4ff,
            1.2,
          );
        }
      }
    const b = out(at(t, 0.02, dur * 0.75)),
      fade = at(t, dur * 0.55, dur * 0.45);
    disc(LOW, 0.95 * out(at(t, 0.02, 0.08)), 0x2a2630, 0, 0.8 * (1 - fade));
    put(RIDGE, 0, 0, 0, 0, 0, 0, 2 * b, 0.3 * (1 - b), 2 * b, 0x9fe4ff, 0.9);
    const f = 0.75 * (1 - at(t, 0.02, 0.14));
    if (t > 0.02) put(BALL, 0, 0.1, 0, 0, 0, 0, f * 1.3, f * 0.6, f * 1.3, 0xffffff, 1.2);
    for (let i = 0; i < 6; i++) {
      // sparks crawling out over the ground
      const a = (i / 6) * TAU + s.r[i],
        r = 0.4 + 1.3 * b,
        j = (s.r[(i + blink) % 24] - 0.5) * 0.7;
      if (fade < 1 && t > 0.03)
        limb(
          BOLT,
          cos(a) * r * 0.55,
          0.07,
          sin(a) * r * 0.55,
          cos(a + j) * r,
          0.07,
          sin(a + j) * r,
          0.045 * (1 - fade),
          0xc9f2ff,
          1.2,
        );
    }
    if (passed(s, 0.02)) sparks(9, p.x, p.y + 0.2, p.z, 0xbfeaff, { spd: 8, life: 0.35 });
  },
  { randoms: 24 },
);
export function spawnLightningStrike(scene, targetPos, dur = 0.45) {
  const s = lay(lightning, scene, dur, targetPos);
  s.v.dur = dur;
  return s.root;
}

/* ───────── 9. shockwave ───────── */
const shock = effect(
  'shock',
  8,
  (s, t, k) => {
    const { r, color } = s.v,
      o = out(min(1, k / 0.8)),
      R = r * o,
      low = 1 - at(k, 0.45, 0.55),
      high = min(0.55, 0.2 + r * 0.06),
      two = r * 0.86 * out(at(k, 0.14, 0.8));
    put(
      RIDGE,
      0,
      0,
      0,
      0,
      0,
      0,
      R,
      high * low * (1.6 - 0.6 * at(k, 0, 0.2)),
      R,
      color,
      0.5,
      1 - at(k, 0.8, 0.2),
    );
    if (k > 0.14)
      put(
        RIDGE,
        0,
        0,
        0,
        0,
        1,
        0,
        two,
        high * 0.5 * low,
        two,
        0xfff3d6,
        0.35,
        0.8 - 0.8 * at(k, 0.6, 0.4),
      );
    disc(LOW, R * 0.97, color, 0.3, 0.42 * (1 - at(k, 0, 0.6)));
    const n = min(14, 8 + Math.round(r));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.6 * s.r[i]) / n) * TAU,
        w = min(0.42, 0.12 + r * 0.06) * (0.7 + 0.5 * s.r[i + 1]) * sin(min(1, k * 1.05) * Math.PI),
        d = max(0, R * 0.9 - w);
      put(
        PUFF,
        cos(a) * d,
        0.12 + 0.35 * k * s.r[i],
        sin(a) * d,
        0,
        a + k * 3,
        0,
        w,
        w * 0.75,
        w,
        0xeadfc6,
        0.1,
        0.8 - 0.5 * k,
      );
    }
    chips(s, ROCK, 8, t, min(0.6, s.dur), r * 0.12, r * 0.6, 3.6, 0.12, 0x8d837a);
  },
  { randoms: 16 },
);
/** 9. A ring that runs out to maxRadius and flattens there. */
export function spawnShockwave(scene, pos, maxRadius = 4.5, color = 0xffd24a, dur = 0.55) {
  const s = lay(shock, scene, dur, pos);
  s.v.r = maxRadius;
  s.v.color = color;
  return s.root;
}

/* ───────── 10. meteor ───────── */
const LAND = 0.65,
  CRATER = 2.2;
const meteor = effect(
  'meteor',
  6,
  (s, t, k) => {
    const dur = s.v.dur,
      hit = dur * LAND,
      p = s.root.position;
    if (t < hit) {
      const f = t / hit,
        fall = f * f,
        x = 2.8 * (1 - fall),
        y = 11 * (1 - fall) + 0.6,
        z = -1.8 * (1 - fall),
        r = CRATER * (1.25 - 0.25 * out(f)); // closes in on the place, pale so it is not taken for an enemy's warning
      put(
        RIDGE,
        0,
        0,
        0,
        0,
        t * 2,
        0,
        r,
        0.12,
        r,
        0xf3e3c8,
        0.35,
        min(1, f * 5) * (0.6 + 0.4 * sin(t * 26)),
      );
      const shade = CRATER * 0.75 * (0.25 + 0.75 * fall);
      disc(LOW, shade, 0x2a2026, 0, 0.25 + 0.5 * fall);
      put(ROCK, x, y, z, t * 9, 0, t * 6, 0.85, 0.85, 0.85, 0x6a3422, 0.35);
      for (let i = 0; i < 5; i++) {
        const l = 2.1 + 0.6 * sin(t * 30 + i * 2),
          a = (i / 5) * TAU + t * 5;
        put(
          FLAME,
          x + cos(a) * 0.3,
          y + 0.15,
          z + sin(a) * 0.3,
          1.28,
          2.14 + sin(a) * 0.12,
          a,
          1.9,
          1.9,
          l,
          i % 2 ? 0xffc040 : 0xff5a14,
          0.8,
        );
      }
      return;
    }
    const e = t - hit,
      len = dur - hit,
      q = e / len,
      cool = at(q, 0.1, 0.6),
      ring = CRATER * out(at(q, 0, 0.5));
    disc(LOW, CRATER * out(at(e, 0, 0.06)), 0x33211d, 0, 1 - at(q, 0.7, 0.3));
    disc(
      0.03,
      CRATER * 0.7 * (1 - 0.4 * cool),
      tint(0xff6a1a, 0x4a221a, cool),
      0.8 * (1 - cool),
      1 - at(q, 0.6, 0.3),
    );
    put(RIDGE, 0, 0, 0, 0, 0, 0, ring, 0.6 * (1 - at(q, 0.1, 0.6)), ring, 0xffb347, 0.7);
    const f = 1.5 * back(at(e, 0, 0.07)) * (1 - at(q, 0.12, 0.35));
    put(
      PUFF,
      0,
      0.2,
      0,
      0,
      0,
      0,
      f,
      f * 0.7,
      f,
      q < 0.18 ? 0xfff0c0 : 0xff8a2a,
      1,
      1 - at(q, 0.15, 0.4),
    );
    for (let i = 0; i < 7; i++) {
      // tongues of fire standing up from the crater
      const a = (i / 7) * TAU + s.r[i],
        h = 1.7 * sin(at(q, 0, 0.55) * Math.PI) * (0.6 + 0.6 * s.r[i + 1]);
      put(
        FLAME,
        cos(a) * 0.9,
        0.1,
        sin(a) * 0.9,
        1.25,
        a,
        0,
        1.3,
        1.3,
        h,
        i % 2 ? 0xffb02e : 0xff5a14,
        0.8,
      );
    }
    chips(s, ROCK, 11, e, min(0.75, len), 0.4, 2.4, 5.5, 0.26, 0x5a3226, 0.15);
    if (passed(s, hit)) {
      puff(14, p.x, p.y + 0.3, p.z, 0xff8a3a, { spd: 5, up: 3, size: 0.6, life: 0.6 });
      sparks(12, p.x, p.y + 0.4, p.z, 0xffa040, { spd: 9, life: 0.5 });
    }
  },
  { randoms: 16 },
);
/** 10. Lands at 65% of dur; the crater is 2.2 in radius. */
export function spawnMeteorDrop(scene, targetPos, dur = 1.25) {
  const s = lay(meteor, scene, dur, targetPos);
  s.v.dur = dur;
  return s.root;
}

/* ───────── 11. spin slash ───────── */
const spin = effect('spin', 6, (s, t, k) => {
  const { r, color } = s.v,
    turn = out(min(1, k / 0.85)) * TAU * 1.35,
    R = r * (0.86 + 0.14 * out(at(k, 0, 0.35))),
    thin = 1 - inn(at(k, 0.35, 0.65)),
    fat = 1.7 * back(at(k, 0, 0.18));
  put(SWEEP, 0, 0, 0, 0.05, turn, 0.05, R, fat * thin, R, color, 0.5);
  put(
    SWEEP_GHOST,
    0,
    0.02,
    0,
    0.05,
    turn - 0.5,
    0.05,
    R * 0.9,
    fat * thin * 0.7,
    R * 0.9,
    0xffffff,
    0.9,
    0.75 * thin,
  );
  put(
    SWEEP_GHOST,
    0,
    -0.12,
    0,
    -0.04,
    turn - 1.3,
    0,
    R * 0.78,
    fat * thin * 0.6,
    R * 0.78,
    color,
    0.4,
    0.5 * thin,
  );
});
export function spawnSpinSlash(scene, pos, radius = 2.6, color = 0xfff0c8, dur = 0.32) {
  const s = start(spin, scene, dur, pos.x, floor(pos.x, pos.z, pos.y) + 1.05, pos.z);
  s.v.r = radius;
  s.v.color = color;
  return s.root;
}
