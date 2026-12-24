// Effects that come up out of the ground: vines, bony hands, stone spikes, a fissure and a cage of ribs.
import { TAU, clamp } from '../../core/core.js';
import { puff } from '../../effects/fx.js';
import { pitAt } from '../../world/world.js';
import {
  effect,
  start,
  put,
  nest,
  unnest,
  tint,
  stand,
  passed,
  floor,
  at,
  out,
  inn,
  back,
  mix,
  smooth,
  LOW,
} from './engine.js';
import { DISC, ROCK, SPIRE, VINE, LEAF, RIB, PALM, FINGER, CRACK } from './shapes.js';

const { sin, cos, max, min } = Math,
  DIRT = 0x5a4636;
const dust = (x, y, z, n = 4, spread = 0.3) =>
  puff(n, x, y + 0.15, z, 0xcbbda4, {
    spd: 1.6,
    up: 1.2,
    size: 0.42,
    life: 0.45,
    spread,
    power: 0.4,
  });
// a heap of earth pushed up round x, z: k 0 to 1, then sinking by `down`
function heap(s, x, y, z, r, k, down, n = 5, first = 0) {
  for (let i = 0; i < n; i++) {
    const q = s.r[(i + first) % s.r.length],
      a = ((i + q * 0.6) / n) * TAU,
      w = r * (0.24 + 0.14 * q) * back(clamp(k * 1.4 - q * 0.4, 0, 1), 2.6);
    put(
      ROCK,
      x + cos(a) * r,
      y + w * 0.2 - down * w * 1.5,
      z + sin(a) * r,
      q * 5,
      a,
      0,
      w,
      w * 0.8,
      w,
      i % 2 ? DIRT : 0x7b6450,
    );
  }
}

/* ───────── 4. vines ───────── */
const vines = effect(
  'vines',
  10,
  (s, t, k) => {
    const dur = s.v.dur,
      end = min(0.5, dur * 0.28),
      dry = at(t, dur - end, end * 0.6),
      p = s.root.position;
    heap(s, 0, 0, 0, 0.8, at(t, 0, 0.12), at(t, dur - end * 0.4, end * 0.4), 7);
    const beat = 1 - 0.08 * max(0, sin(t * 6)) ** 3; // squeezes
    for (let i = 0; i < 4; i++) {
      const b = back(at(t, 0.05 + i * 0.035, 0.24), 2.2),
        grab = out(at(t, 0.14 + i * 0.03, 0.2)),
        down = inn(at(t, dur - end + 0.08 * i, end * 0.75)),
        w = mix(1.25, 0.8, grab) * (grab < 1 ? 1 : beat) * (1 + 0.3 * dry);
      put(
        VINE,
        0,
        -0.08 - down * 2,
        0,
        0,
        (i / 4) * TAU - (1 - grab) * 1.3 + 0.05 * sin(t * 5 + i),
        0.04 * sin(t * 8 + i),
        w,
        (i % 2 ? 1.45 : 1.8) * max(0.03, b) * (1 - 0.15 * dry),
        w,
        tint(i % 2 ? 0x3f9a45 : 0x57b04a, 0x7a6238, dry),
        0.08,
      );
    }
    if (dry > 0)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + s.r[i],
          r = 0.75 + 0.5 * at(t, dur - end, end),
          w = 0.17 * (1 - at(t, dur - end * 0.3, end * 0.3));
        put(
          LEAF,
          cos(a) * r,
          max(0.05, 1.3 * s.r[i] + 0.4 - 1.7 * at(t, dur - end, end)),
          sin(a) * r,
          t * 5,
          a,
          t * 4,
          w,
          w,
          w,
          0xa8944a,
        );
      }
    if (passed(s, 0.05)) dust(p.x, p.y, p.z, 6, 0.6);
  },
  { randoms: 8 },
);
export function spawnVineSnare(scene, targetPos, dur = 2.2) {
  const s = start(vines, scene, dur, targetPos.x, floor(targetPos.x, targetPos.z), targetPos.z);
  s.v.dur = dur;
  return s.root;
}

/* ───────── 15. bony hands ───────── */
const hands = effect(
  'hands',
  6,
  (s, t, k) => {
    const { from, to } = s.v,
      p = s.root.position,
      pull = smooth(at(k, 0.38, 0.44)), // the drag runs from 38% to 82% of dur
      up = back(at(k, 0.03, 0.17), 1.8),
      grip = back(at(k, 0.2, 0.15), 2.4),
      sink = inn(at(k, 0.82, 0.18)),
      moving = pull > 0 && pull < 1;
    p.x = mix(from.x, to.x, pull);
    p.z = mix(from.z, to.z, pull);
    p.y = mix(p.y, floor(p.x, p.z), 0.5);
    s.root.updateMatrixWorld();
    const hole = 1.05 * out(at(k, 0, 0.14)) * (1 - inn(at(k, 0.88, 0.12)));
    put(DISC, 0, LOW, 0, 0, 0, 0, hole, 1, hole, 0x2a1236, 0.1);
    put(DISC, 0, 0.03, 0, 0, 0, 0, hole * 0.7, 1, hole * 0.7, 0x5a2487, 0.45, 0.8);
    heap(s, 0, 0, 0, 0.95, at(k, 0, 0.14), at(k, 0.86, 0.14), 7);
    for (const side of [-1, 1]) {
      const tug = moving ? sin(t * 26 + side) * 0.05 : 0;
      nest(
        side * mix(0.78, 0.5, grip),
        -1.5 + 2.1 * up - sink * 2.2 + tug,
        moving ? 0.12 : 0,
        moving ? 0.3 * sin(pull * Math.PI) : 0,
        -side * (Math.PI / 2 - 0.25),
        side * 0.12 * (1 - grip),
        1.45,
      );
      put(PALM, 0, 0, 0, 0.1 + 0.25 * grip, 0, 0, 1, 1, 1, 0xefe5cf, 0.12);
      for (let f = 0; f < 4; f++) {
        const late = back(at(k, 0.2 + f * 0.018, 0.13), 2.2),
          open = -0.45 + 0.12 * sin(t * 20 + f * 2) * (1 - min(1, late));
        put(
          FINGER,
          (f - 1.5) * 0.145,
          0.4,
          0.1 * grip,
          mix(open, 0.75, late),
          0,
          (f - 1.5) * -0.12,
          0.62,
          f === 0 || f === 3 ? 0.5 : 0.6,
          0.62,
          0xefe5cf,
          0.12,
        );
      }
      put(
        FINGER,
        side * -0.27,
        0.12,
        0.05,
        mix(-0.1, 0.8, grip),
        0,
        side * 0.7,
        0.62,
        0.45,
        0.62,
        0xefe5cf,
        0.12,
      );
      unnest();
    }
    if (passed(s, s.dur * 0.04)) dust(p.x, p.y, p.z, 6, 0.6);
    if (moving && (s.v.puff -= t - s.last) < 0) {
      s.v.puff = 0.06;
      dust(p.x, p.y, p.z, 1, 0.5);
    }
  },
  { randoms: 8 },
);
/** 15. The drag runs from 38% to 82% of dur, eased in and out. */
export function spawnSkeletonGrab(scene, targetPos, pullToPos, dur = 1.1) {
  const to = pullToPos || targetPos,
    s = start(hands, scene, dur, targetPos.x, floor(targetPos.x, targetPos.z), targetPos.z);
  s.root.rotation.y = Math.atan2(to.x - targetPos.x, to.z - targetPos.z);
  s.v.from = { x: targetPos.x, z: targetPos.z };
  s.v.to = { x: to.x, z: to.z };
  s.v.puff = 0;
  return s.root;
}

/* ───────── things in a line ───────── */
const LONGEST = 14;
// Pieces stand along +z of the effect, each on its own ground; over a chasm there is none
function line(kind, scene, origin, dir, count, dur, dist) {
  const s = start(
    kind,
    scene,
    dur,
    origin.x,
    floor(origin.x, origin.z),
    origin.z,
    Math.atan2(dir.x, dir.z),
  );
  s.v.n = min(LONGEST, count);
  for (let i = 0; i < s.v.n; i++) {
    const d = dist(i);
    if (pitAt(origin.x + dir.x * d, origin.z + dir.z * d)) s.y[i] = NaN;
    else stand(s, i, 0, d);
  }
  return s;
}

/* ───────── 16. stone spikes ───────── */
const spikes = effect(
  'spikes',
  7,
  (s, t) => {
    const { n, gap, wave, slow } = s.v,
      p = s.root.position;
    for (let i = 0; i < n; i++) {
      const lt = (t - i * wave) / slow,
        g = s.y[i];
      if (lt < -0.06 || lt > 1 || Number.isNaN(g)) continue;
      const z = (i + 1) * gap,
        h = 1.25 + min(i, 7) * 0.17 + 0.2 * s.r[i],
        wide = 1.15 + min(i, 7) * 0.09,
        up = out(at(lt, 0, 0.1)),
        jump = back(at(lt, 0, 0.2), 2.6),
        down = inn(at(lt, 0.66, 0.32)),
        shake = 0.02 * sin(t * 70 + i) * (at(lt, 0.5, 0.16) + 0.4 * (lt < 0.3 ? 1 : 0));
      heap(s, 0, g, z, 0.5 * wide, at(lt, -0.06, 0.12), down, 5, i);
      if (lt >= 0)
        put(
          SPIRE,
          shake,
          g - h * (1 - up) * 0.9 - down * h * 1.1,
          z,
          0.16 + 0.1 * s.r[i],
          (s.r[i] - 0.5) * 1.6,
          (s.r[i + 1] - 0.5) * 0.3,
          wide * (1.25 - 0.25 * min(1, jump)),
          h * max(0.1, jump),
          wide * (1.25 - 0.25 * min(1, jump)),
          i % 2 ? 0x8d847c : 0xa0978e,
        );
      if (passed(s, max(0.001, i * wave))) {
        const a = s.root.rotation.y;
        dust(p.x + sin(a) * z, p.y + g, p.z + cos(a) * z, 3, 0.35);
      }
    }
  },
  { randoms: 16, grounds: LONGEST },
);
/** 16. Spike i stands at (i + 1) * spacing and comes up i * 0.09 s in (sooner if dur is too short for all of them). */
export function spawnStoneSpikeLine(scene, origin, dir, count = 6, spacing = 1.45, dur = 1.5) {
  const s = line(spikes, scene, origin, dir, count, dur, (i) => (i + 1) * spacing);
  s.v.gap = spacing;
  s.v.wave = min(0.09, (dur * 0.5) / s.v.n);
  s.v.slow = min(1.1, dur - s.v.wave * (s.v.n - 1)); // seconds one spike lasts
  return s.root;
}

/* ───────── 17. fissure ───────── */
const fissure = effect(
  'fissure',
  6,
  (s, t) => {
    const { n, gap, color, dur, wave } = s.v,
      p = s.root.position,
      yaw = s.root.rotation.y,
      end = min(0.45, dur * 0.35);
    for (let i = 0; i < n; i++) {
      const lt = t - i * wave,
        g = s.y[i];
      if (lt < 0 || Number.isNaN(g)) continue;
      const z = (i + 0.5) * gap,
        x = (s.r[i] - 0.5) * 0.24,
        turn = (s.r[i + 1] - 0.5) * 0.3,
        b = back(at(lt, 0, 0.14), 2.6),
        shut = inn(at(t, dur - end + (i / n) * end * 0.45, end * 0.55)), // heals from the near end
        w = (0.75 + 0.35 * s.r[i + 2]) * b * (1 - shut),
        l = gap * 1.22 * out(at(lt, 0, 0.09)),
        heat = 0.75 + 0.3 * sin(t * 9 - i * 1.1);
      if (w < 0.02) continue;
      const flip = i % 2 ? -1 : 1;
      put(CRACK, x, g + LOW, z, 0, turn, 0, flip * w * 1.5, 1, l * 1.06, 0x2b1a18);
      put(CRACK, x, g + 0.03, z, 0, turn, 0, flip * w * 0.95, 1, l, color, heat);
      put(CRACK, x, g + 0.036, z, 0, turn, 0, flip * w * 0.42, 1, l * 0.9, 0xfff0b8, 0.9);
      for (let j = 0; j < 2; j++) {
        // slabs tipped up along the lips
        const q = s.r[(i * 2 + j) % 16],
          side = j ? 1 : -1,
          r = 0.17 * (0.7 + 0.6 * q) * b * (1 - shut);
        put(
          ROCK,
          x + side * (0.5 * w + 0.1),
          g + r * 0.35,
          z + (q - 0.5) * gap * 0.7,
          q * 4,
          q * 6,
          side * 0.5,
          r,
          r * 0.7,
          r * 1.3,
          0x5b4a42,
        );
      }
      if (passed(s, max(0.001, i * wave)))
        puff(3, p.x + sin(yaw) * z, p.y + g + 0.15, p.z + cos(yaw) * z, color, {
          spd: 1.2,
          up: 3.2,
          grav: 5,
          size: 0.28,
          life: 0.5,
        });
    }
  },
  { randoms: 17, grounds: LONGEST },
);
/** 17. Piece i lies at (i + 0.5) * spacing and opens i * 0.06 s in. */
export function spawnGroundFissure(
  scene,
  origin,
  dir,
  count = 6,
  spacing = 1.2,
  color = 0xff6a1a,
  dur = 1.3,
) {
  const s = line(fissure, scene, origin, dir, count, dur, (i) => (i + 0.5) * spacing);
  Object.assign(s.v, { gap: spacing, color, dur, wave: min(0.06, (dur * 0.4) / s.v.n) });
  return s.root;
}

/* ───────── 18. cage of ribs ───────── */
const RIBS = 9;
const cage = effect(
  'cage',
  6,
  (s, t, k) => {
    const { r, dur } = s.v,
      end = min(0.45, dur * 0.25),
      p = s.root.position,
      size = 2.1,
      R = r - 0.2;
    put(
      DISC,
      0,
      LOW,
      0,
      0,
      0,
      0,
      r * out(at(t, 0, 0.14)),
      1,
      r * out(at(t, 0, 0.14)),
      0x3a2a30,
      0,
      0.6 * (1 - at(t, dur - 0.2, 0.2)),
    );
    for (let i = 0; i < RIBS; i++) {
      const a = (i / RIBS) * TAU,
        wait = 0.05 + i * 0.016,
        b = back(at(t, wait, 0.17), 2.4),
        shut = back(at(t, 0.24, 0.13), 3), // all snap inwards together
        fall = at(t, dur - end + 0.12 * s.r[i] * end, end * 0.8),
        shake = 0.03 * sin(t * 34 + i * 2) * max(0, sin(t * 3.1)) ** 6; // whoever is inside rattles it
      if (t < wait) continue;
      put(
        RIB,
        cos(a) * R,
        s.y[i] - size * (1 - min(1, b)) - inn(fall) * 2.3,
        sin(a) * R,
        0,
        -a,
        mix(-0.35, 0.16, shut) + shake - fall * 0.7,
        size * 0.95,
        size * (0.9 + 0.1 * b + (i % 2 ? 0 : 0.12)),
        size * 0.95,
        i % 2 ? 0xe6dcc6 : 0xf4ecda,
        0.08,
      );
      const w = 0.17 * back(at(t, wait, 0.12)) * (1 - at(t, dur - 0.2, 0.2));
      put(
        ROCK,
        cos(a + 0.35) * (r - w),
        s.y[i] + w * 0.2,
        sin(a + 0.35) * (r - w),
        a,
        a * 3,
        0,
        w,
        w * 0.8,
        w,
        DIRT,
      );
    }
    if (passed(s, 0.06)) dust(p.x, p.y, p.z, 7, r * 0.7);
    if (passed(s, dur - end)) dust(p.x, p.y, p.z, 5, r * 0.7);
  },
  { randoms: RIBS, grounds: RIBS },
);
export function spawnBoneCage(scene, targetPos, radius = 1.35, dur = 2.1) {
  const s = start(cage, scene, dur, targetPos.x, floor(targetPos.x, targetPos.z), targetPos.z);
  s.v.r = radius;
  s.v.dur = dur;
  for (let i = 0; i < RIBS; i++) {
    const a = (i / RIBS) * TAU;
    stand(s, i, cos(a) * radius, sin(a) * radius);
    s.y[i] = clamp(s.y[i], -0.6, 1);
  }
  return s.root;
}
