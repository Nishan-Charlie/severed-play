// Effects that stay on a patch of ground: pools, ice, clouds, healing and portals. The outer edge is always the radius asked for,
// because it shows the area that is hit. Flat pieces lie under 0.045 so that enemy warning shapes are drawn over them.
import { TAU } from '../../core/core.js';
import { puff, sparks } from '../../effects/fx.js';
import {
  effect,
  put,
  tint,
  stand,
  passed,
  at,
  out,
  inn,
  back,
  smooth,
  lay,
  LOW,
  chips,
} from './engine.js';
import {
  BALL,
  PUFF,
  DISC,
  RIDGE,
  HOOP,
  ROCK,
  SHARD,
  GEM,
  SWEEP_GHOST,
  PLUS,
  disc,
} from './shapes.js';

const { sin, cos, max, min } = Math;

/* ───────── 3. magma pool ───────── */
const RIM = 13;
const magma = effect(
  'magma',
  6,
  (s, t, k) => {
    const { r, dur } = s.v,
      end = min(0.8, dur * 0.3),
      cool = at(t, dur - end, end * 0.7),
      gone = at(t, dur - end * 0.35, end * 0.35),
      rise = back(at(t, 0.05, 0.28), 1.4),
      p = s.root.position;
    disc(LOW, r * out(at(t, 0, 0.13)), 0x33201c, 0, 1 - gone);
    const lava = r * 0.9 * min(1.06, rise) * (1 - 0.25 * inn(cool));
    disc(0.03, lava, tint(0xb03a10, 0x4a221a, cool), 0.35 * (1 - cool), 1 - gone);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + t * 0.35,
        d = 0.42 * lava,
        w = lava * (0.22 + 0.04 * sin(t * 2.6 + i * 2)) * (1 - cool);
      put(DISC, cos(a) * d, 0.036 + i * 0.002, sin(a) * d, 0, a, 0, w * 1.25, 1, w, 0xf07a1c, 0.55);
    }
    for (let i = 0; i < RIM; i++) {
      const w = min(0.34, r * 0.13) * (0.65 + 0.5 * s.r[i]),
        a = ((i + 0.35 * s.r[i + 3]) / RIM) * TAU,
        b = back(at(t, 0.04 + 0.1 * s.r[i], 0.2), 2.6),
        sink = at(t, dur - end * 0.6 + 0.2 * end * s.r[i + 1], end * 0.4);
      if (Math.abs(s.y[i]) < 1.2)
        put(
          ROCK,
          cos(a) * (r - w),
          s.y[i] + w * (0.25 - 1.6 * (1 - b)) - sink * w * 1.6,
          sin(a) * (r - w),
          s.r[i] * 6,
          a,
          0,
          w,
          w * 0.8,
          w,
          0x4a302a,
          0,
        );
    }
    for (let i = 0; i < 7; i++) {
      const c = (t * (0.75 + 0.5 * s.r[i]) + s.r[i + 5]) % 1, // swells, then bursts at the end of its cycle
        n = Math.floor(t * (0.75 + 0.5 * s.r[i]) + s.r[i + 5]),
        a = (s.r[i] + n * 0.38) * TAU,
        d = lava * (0.15 + 0.62 * s.r[(i + n) % 16]),
        pop = at(c, 0.86, 0.1),
        w = (0.1 + 0.17 * s.r[i + 2]) * (c < 0.86 ? back(at(c, 0.1, 0.7)) : 1 + pop) * (1 - cool);
      if (c > 0.96 || t < 0.25) continue;
      if (pop > 0)
        put(HOOP, cos(a) * d, 0.13, sin(a) * d, 0, 0, 0, w * 1.3, 1 - pop, w * 1.3, 0xffd45a, 0.9);
      else
        put(
          BALL,
          cos(a) * d,
          0.02 + w * 0.2,
          sin(a) * d,
          0,
          0,
          0,
          w,
          w * (0.7 + 0.3 * c),
          w,
          0xff9a2a,
          0.7,
        );
    }
    if (passed(s, 0.06))
      puff(9, p.x, p.y + 0.2, p.z, 0xff7a2a, {
        spd: r * 1.1,
        up: 3,
        grav: 6,
        size: 0.3,
        life: 0.5,
      });
    if (passed(s, dur - end))
      puff(7, p.x, p.y + 0.2, p.z, 0x9a8f8a, {
        spd: 0.8,
        up: 1.6,
        size: 0.6,
        spread: r * 0.5,
        power: 0.4,
      });
    if ((s.v.ember -= t - s.last) < 0 && !cool) {
      s.v.ember = 0.16;
      puff(1, p.x, p.y + 0.15, p.z, 0xffa03a, {
        spd: 0.3,
        up: 2.2,
        size: 0.2,
        life: 0.7,
        spread: r * 0.55,
      });
    }
  },
  { randoms: 16, grounds: RIM },
);
export function spawnMagmaPool(scene, pos, radius = 2.6, dur = 3.5) {
  const s = lay(magma, scene, dur, pos);
  Object.assign(s.v, { r: radius, dur, ember: 0.3 });
  for (let i = 0; i < RIM; i++) {
    const a = ((i + 0.35 * s.r[i + 3]) / RIM) * TAU;
    stand(s, i, cos(a) * radius * 0.92, sin(a) * radius * 0.92);
  }
  return s.root;
}

/* ───────── 5. frost ───────── */
const ICE = 9,
  FROST = 1.6;
const frost = effect(
  'frost',
  10,
  (s, t, k) => {
    const dur = s.v.dur,
      crack = max(0.3, dur - 0.4), // when it breaks
      after = t - crack,
      gone = at(t, crack + 0.1, 0.3),
      shake = at(t, crack - 0.35, 0.35) * (after < 0 ? 1 : 0),
      p = s.root.position;
    disc(LOW, FROST * out(at(t, 0, 0.16)), 0x5fb0d8, 0.05, 0.7 * (1 - gone));
    disc(0.032, FROST * 0.72 * back(at(t, 0.05, 0.2)), 0x9fdcf2, 0.08, 0.6 * (1 - gone));
    if (after < 0)
      for (let i = 0; i < ICE; i++) {
        const a = ((i + 0.4 * s.r[i]) / ICE) * TAU,
          b = back(at(t, 0.05 + i * 0.018, 0.17), 2.8),
          h = (i % 2 ? 0.75 : 1.25) + 0.45 * s.r[i + 1],
          far = i % 2 ? 1.22 : 0.92,
          j = shake * 0.07 * sin(t * 90 + i * 2),
          glint = max(0, sin(t * 5 - i * 0.7)) ** 8;
        put(
          SHARD,
          cos(a) * far + j,
          -0.05,
          sin(a) * far,
          0,
          -a,
          -0.3 - 0.25 * (1 - min(1, b)) + j,
          0.95 * (0.6 + 0.4 * b),
          h * max(0.02, b),
          0.95 * (0.6 + 0.4 * b),
          i % 2 ? 0x9fdcfa : 0xc4ecff,
          0.28 + glint * 0.6 + shake * 0.4,
        );
      }
    else {
      chips(s, GEM, 14, after, 0.4, 0.8, 1.5, 4.2, 0.62, 0xc9f0ff, 0.45);
      const r = FROST * (0.6 + 0.4 * out(after / 0.3));
      put(RIDGE, 0, 0, 0, 0, 0, 0, r, 0.25 * (1 - at(after, 0, 0.3)), r, 0xe8fbff, 0.6);
    }
    if (passed(s, 0.05))
      puff(8, p.x, p.y + 0.3, p.z, 0xbfeaff, {
        spd: 2.4,
        up: 1.2,
        size: 0.4,
        life: 0.5,
        power: 0.7,
      });
    if (passed(s, crack))
      sparks(10, p.x, p.y + 0.7, p.z, 0xbfeaff, { spd: 6, life: 0.4, power: 2 });
  },
  { randoms: 14 },
);
export function spawnFrostFreeze(scene, targetPos, dur = 2.4) {
  const s = lay(frost, scene, dur, targetPos);
  s.v.dur = dur;
  return s.root;
}

/* ───────── 6. poison cloud ───────── */
const EDGE = 13;
const poison = effect(
  'poison',
  5,
  (s, t, k) => {
    const { r, dur } = s.v,
      end = min(0.8, dur * 0.3),
      thin = at(t, dur - end, end),
      open = min(1, back(at(t, 0, 0.32), 1.1)),
      size = min(0.5, r * 0.2);
    disc(LOW, r * open, 0x6f9c2c, 0.12, 0.42 * (1 - thin));
    // the rim: low lumps whose outer side is the radius, rolling round
    for (let i = 0; i < EDGE; i++) {
      const a = ((i + 0.3 * s.r[i]) / EDGE) * TAU + t * 0.22,
        w =
          size *
          (0.75 + 0.4 * s.r[i + 1]) *
          (1 + 0.16 * sin(t * 3 + i * 1.9)) *
          back(at(t, 0.02 * i, 0.3)),
        d = max(0, r * open - w) + thin * 0.35;
      put(
        PUFF,
        cos(a) * d,
        0.16 + 0.08 * sin(t * 2.2 + i) + thin * 0.5,
        sin(a) * d,
        0,
        t * 0.8 + i,
        0,
        w * (1 - thin * 0.6),
        w * 0.8 * (1 - thin * 0.6),
        w * (1 - thin * 0.6),
        i % 2 ? 0xa4dc42 : 0x6fa52c,
        0.2,
        0.86 * (1 - thin * 0.8),
      );
    }
    // wisps that well up inside, see-through so that whoever stands in it is not hidden
    for (let i = 0; i < 8; i++) {
      const v = t * (0.42 + 0.2 * s.r[i]) + s.r[i + 4],
        c = v % 1,
        n = Math.floor(v),
        a = (s.r[i] + n * 0.31) * TAU,
        d = r * 0.68 * Math.sqrt(s.r[(i * 3 + n) % 16]),
        w = size * 1.15 * sin(c * Math.PI) ** 0.7 * open * (1 - thin);
      put(
        PUFF,
        cos(a) * d,
        0.2 + c * 1.25,
        sin(a) * d,
        0,
        t + i,
        0,
        w,
        w * (0.75 + 0.35 * c),
        w,
        i % 3 ? 0x9bd63b : 0xc7ee6a,
        0.2,
        0.5 * (1 - c * 0.6),
      );
    }
    for (let i = 0; i < 5; i++) {
      const c = (t * 0.9 + s.r[i + 9]) % 1,
        a = s.r[i + 2] * TAU,
        w = 0.09 * back(at(c, 0, 0.3)) * (c < 0.9 ? 1 : 0) * (1 - thin);
      put(
        BALL,
        cos(a) * r * 0.6,
        0.1 + c * 1.1,
        sin(a) * r * 0.6 * s.r[i],
        0,
        0,
        0,
        w,
        w,
        w,
        0xd6f57a,
        0.5,
      );
    }
  },
  { randoms: 16 },
);
export function spawnPoisonCloud(scene, pos, radius = 2.2, dur = 3.2) {
  const s = lay(poison, scene, dur, pos);
  s.v.r = radius;
  s.v.dur = dur;
  return s.root;
}

/* ───────── 12. healing ───────── */
const heal = effect(
  'heal',
  4,
  (s, t, k) => {
    disc(LOW, 1.25 * back(at(k, 0, 0.18)), 0x4fe0b0, 0.4, 0.4 * (1 - at(k, 0.3, 0.6)));
    for (let i = 0; i < 3; i++) {
      const c = at(k, i * 0.17, 0.62);
      if (c <= 0 || c >= 1) continue;
      const r = 1.15 * back(at(c, 0, 0.3)) * (1 - 0.35 * inn(c));
      put(
        HOOP,
        0,
        0.1 + 2.3 * smooth(c),
        0,
        0.1 * sin(t * 6 + i),
        0,
        0.1 * cos(t * 6 + i),
        r,
        1.6 * (1 - inn(c)),
        r,
        0x49e6b4,
        0.6,
      );
    }
    for (let i = 0; i < 8; i++) {
      const c = at(k, 0.04 + i * 0.065, 0.45);
      if (c <= 0 || c >= 1) continue;
      const a = i * 2.4 + c * 1.6,
        r = 0.65 + 0.4 * s.r[i],
        w = 0.24 * back(at(c, 0, 0.25), 3) * (1 - at(c, 0.7, 0.3)) * (0.8 + 0.4 * s.r[i + 1]);
      put(
        PLUS,
        cos(a) * r,
        0.3 + 1.9 * out(c),
        sin(a) * r,
        -0.7,
        0,
        0.25 * sin(t * 7 + i),
        w,
        w,
        w,
        i % 2 ? 0x8dffd2 : 0xeafff4,
        0.7,
      );
    }
  },
  { randoms: 9 },
);
export const spawnHealAura = (scene, pos, dur = 1.4) => lay(heal, scene, dur, pos).root;

/* ───────── 13. void portal ───────── */
const portal = effect(
  'portal',
  6,
  (s, t, k) => {
    const { r, dur } = s.v,
      end = min(0.4, dur * 0.2),
      shut = inn(at(t, dur - end, end)),
      open = min(1, back(at(t, 0.06, 0.3), 1.6)) * (1 - shut),
      R = r * open,
      p = s.root.position,
      wind = t * 2.2 + shut * 6;
    disc(LOW, R * 0.96, 0x150a22, 0, 1);
    put(RIDGE, 0, 0, 0, 0, wind, 0, R, 0.16 + 0.05 * sin(t * 7) + shut * 0.5, R, 0x9a4fd0, 0.6);
    for (let i = 0; i < 4; i++) {
      // arms of the swirl, faster towards the middle
      const q = 0.92 - i * 0.21;
      put(
        SWEEP_GHOST,
        0,
        0.1 + i * 0.012,
        0,
        0,
        wind * (1.3 + i * 0.8) + i * 1.7,
        0,
        R * q,
        0.06,
        R * q,
        i % 2 ? 0x5b1f9a : 0xa858e8,
        0.7,
      );
    }
    for (let i = 0; i < 9; i++) {
      const c = (t * 0.8 + s.r[i]) % 1,
        a = i * 0.7 + c * 4.5 + wind * 0.5,
        d = R * 0.95 * (1 - c * c),
        w = 0.1 * sin(c * Math.PI) * open;
      put(
        BALL,
        cos(a) * d,
        0.08 + 0.55 * sin(c * Math.PI) * s.r[i + 2],
        sin(a) * d,
        0,
        0,
        0,
        w,
        w,
        w,
        0xd29aff,
        0.8,
      );
    }
    if (passed(s, dur - 0.06)) sparks(8, p.x, p.y + 0.15, p.z, 0xb060ff, { spd: 5, life: 0.35 });
  },
  { randoms: 11 },
);
export function spawnVoidPortal(scene, pos, radius = 1.6, dur = 2.6) {
  const s = lay(portal, scene, dur, pos);
  s.v.r = radius;
  s.v.dur = dur;
  return s.root;
}
