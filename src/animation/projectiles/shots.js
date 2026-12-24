// Things that fly: the wind blade, the three bolts, the boomerang, and the meshes combat's shoot() carries.
import { TAU } from '../../core/core.js';
import { puff, sparks } from '../../effects/fx.js';
import {
  effect,
  start,
  take,
  free,
  put,
  drawFrom,
  ride,
  floor,
  at,
  out,
  back,
  mix,
  smooth,
} from './engine.js';
import { BLADE, GHOST, BALL, PUFF, HOOP, GEM, FLAME, ROCK, CHAKRAM } from './shapes.js';

const HUE = { windblade: 0x9fe6ff, fireball: 0xff8a2a, icebolt: 0x9fdcff, orb: 0xb27aff };

// Each draws itself around 0,0,0 facing +z: t since it was thrown, z its size
const FLY = {
  windblade(s, t, z) {
    const b = back(at(t, 0, 0.16)),
      x = z * (0.4 + 0.6 * b),
      deep = z * (1.5 - 0.5 * b),
      bank = 0.55 * (1 - out(at(t, 0, 0.22))) + Math.sin(t * 11) * 0.09,
      lag = at(t, 0.03, 0.14) * z,
      mid = s.v.mid; // where its middle is: the edge is 1 ahead of that
    put(BLADE, 0, 0, mid * deep, 0.12, 0, bank, x, z, deep, 0xc4f1ff, 0.45);
    put(
      GHOST,
      0,
      0.03 * z,
      (mid + 0.02) * deep,
      0.12,
      0,
      bank,
      x * 0.93,
      z * 0.9,
      deep,
      0xffffff,
      1,
    );
    for (let i = 1; i < 4; i++) {
      const w = 1 - i * 0.16;
      put(
        GHOST,
        0,
        0,
        mid * z - i * 0.36 * lag,
        0.12,
        0,
        bank * (1 - i * 0.5),
        x * w,
        z * 0.5,
        z * w,
        0x7fd4ff,
        0.35,
        0.75 - i * 0.19,
      );
    }
  },
  fireball(s, t, z) {
    const b = back(at(t, 0, 0.16)) * z,
      f = Math.sin(t * 31) * 0.1;
    put(
      BALL,
      0,
      0,
      0,
      t * 9,
      0,
      0,
      0.36 * b * (1 - f),
      0.36 * b * (1 + f),
      0.4 * b,
      0xff7a1a,
      0.55,
    );
    put(GHOST, 0, 0.04, -0.62 * b, 0.1, 0, 0, 0.62 * b, 0.9 * b, 0.95 * b, 0xffe08a, 0.9);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + t * 7,
        l = (0.75 + 0.35 * Math.sin(t * 27 + i * 2.3)) * at(t, 0.04, 0.16);
      put(
        FLAME,
        Math.cos(a) * 0.17 * b,
        Math.sin(a) * 0.17 * b,
        -0.12 * b,
        Math.sin(a) * 0.22,
        -Math.cos(a) * 0.22,
        a,
        0.62 * b,
        0.62 * b,
        1.25 * l * z,
        i % 2 ? 0xffc53a : 0xff5a14,
        0.75,
      );
    }
    put(
      FLAME,
      0,
      0,
      -0.1 * b,
      0,
      0,
      -t * 9,
      0.95 * b,
      0.95 * b,
      b * (1.5 + f * 2),
      0xff3c0c,
      0.6,
      0.7,
    );
  },
  icebolt(s, t, z) {
    const b = back(at(t, 0, 0.13)) * z,
      long = 1.35 + 0.5 * (1 - at(t, 0, 0.2));
    put(GEM, 0, 0, 0, 0, 0, t * 8, 0.85 * b, 0.85 * b, long * b, 0xc9f0ff, 0.4);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU - t * 10,
        r = 0.36 * b * at(t, 0.06, 0.14);
      put(
        GEM,
        Math.cos(a) * r,
        Math.sin(a) * r,
        -0.32 * z,
        0,
        0,
        a,
        0.3 * b,
        0.3 * b,
        0.55 * b,
        0x7cc4ff,
        0.5,
      );
    }
    for (let i = 1; i < 3; i++)
      put(
        FLAME,
        0,
        0,
        -0.25 * i * z,
        0,
        0,
        t * 5 + i,
        (0.8 - i * 0.2) * b,
        (0.8 - i * 0.2) * b,
        (0.8 + i * 0.35) * z * at(t, 0.03, 0.15),
        0x8fd6ff,
        0.45,
        0.66 - i * 0.2,
      );
  },
  orb(s, t, z) {
    const b = back(at(t, 0, 0.2)) * z,
      beat = 1 + Math.sin(t * 16) * 0.1;
    put(
      BALL,
      0,
      0,
      0,
      t * 5,
      t * 3,
      0,
      0.28 * b * beat,
      0.28 * b * beat,
      0.28 * b * beat,
      0x7a35c8,
      0.55,
    );
    put(BALL, 0, 0.12 * b, 0.05 * b, 0, 0, 0, 0.17 * b, 0.17 * b, 0.17 * b, 0xf3dcff, 0.9);
    for (let i = 0; i < 2; i++) {
      const r = (0.5 + i * 0.12) * b;
      put(HOOP, 0, 0, 0, i ? 1.1 : 0.5, t * (i ? -6 : 7), i ? 0.4 : -0.5, r, r, r, 0xd9a8ff, 0.6);
    }
    for (let i = 1; i < 5; i++) {
      const a = t * 9 - i * 0.7,
        r = 0.2 * z * at(t, 0, 0.2),
        w = (0.17 - i * 0.03) * b;
      put(BALL, Math.cos(a) * r, Math.sin(a) * r, -0.24 * i * z, 0, 0, 0, w, w, w, 0xa060ea, 0.6);
    }
  },
};
// How each breaks: k from 0 to 1
const BREAK = {
  windblade(s, k, z) {
    const o = out(k);
    for (const side of [-1, 1])
      put(
        BLADE,
        side * o * 0.5 * z,
        0,
        s.v.mid * z,
        0.12,
        side * o * 0.7,
        side * o * 0.5,
        z * (0.62 + 0.3 * o),
        z * (1 - k),
        z * (1 - k),
        0xdff7ff,
        0.7,
      );
  },
  fireball(s, k, z) {
    const o = out(k),
      r = z * (0.45 + 0.75 * o);
    put(
      PUFF,
      0,
      0,
      0,
      0,
      0,
      0,
      r,
      r * (1 - k * 0.6),
      r,
      k < 0.35 ? 0xfff0b0 : 0xff7a1a,
      0.9,
      1 - k * k,
    );
    put(HOOP, 0, 0, 0, 0.3, 0, 0, z * 1.6 * o, z * 2 * (1 - k), z * 1.6 * o, 0xffb03a, 0.8);
    lumps(s, ROCK, k, z, 1.3, 0.13, 0x5a2a18, 0.2);
  },
  icebolt(s, k, z) {
    lumps(s, GEM, k, z, 1.2, 0.55, 0xc9f0ff, 0.45);
    const r = z * 0.9 * out(k);
    put(HOOP, 0, 0, 0, 1.2, 0, 0, r, 1.6 * (1 - k), r, 0xe8fbff, 0.7);
  },
  orb(s, k, z) {
    const o = out(k),
      core = z * 0.34 * (1 - k);
    for (let i = 0; i < 2; i++)
      put(
        HOOP,
        0,
        0,
        0,
        i ? 1.1 : 0.4,
        0,
        0,
        z * (0.4 + o),
        2 * (1 - k),
        z * (0.4 + o),
        0xd9a8ff,
        0.8,
      );
    put(BALL, 0, 0, 0, 0, 0, 0, core, core, core, 0xffffff, 1);
    lumps(s, BALL, k, z, 1.1, 0.12, 0xa060ea, 0.6);
  },
};
function lumps(s, shape, k, z, far, size, color, glow) {
  const o = out(k);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + s.r[i],
      r = o * far * z * (0.6 + 0.4 * s.r[i + 1]),
      w = size * z * (1 - k * k) * (0.6 + 0.6 * s.r[i + 2]);
    put(
      shape,
      Math.cos(a) * r,
      0.5 * z * Math.sin(k * 3) * s.r[i + 2] - k * k * 0.5,
      Math.sin(a) * r,
      k * 5 * s.r[i],
      Math.PI / 2 - a,
      k * 4,
      w,
      w,
      w,
      color,
      glow,
    );
  }
}
const END = 0.2; // seconds a break lasts
const bang = (type, x, y, z, size) => {
  sparks(type === 'windblade' ? 4 : 7, x, y, z, HUE[type], { spd: 5 * size, life: 0.3, power: 2 });
  if (type === 'fireball') puff(5, x, y, z, 0xff7a2a, { spd: 1.6, up: 1.5, size: 0.4, life: 0.45 });
};
const trail = (s, type, x, y, z, dt) => {
  s.v.puff -= dt;
  if (s.v.puff > 0 || type === 'windblade') return;
  s.v.puff = 0.07;
  puff(1, x, y, z, HUE[type], { spd: 0.4, up: 0.5, size: 0.24, life: 0.4, spread: 0.12 });
};

/* ───────── effects that fly by themselves ───────── */
const flight = effect(
  'flight',
  18,
  (s, t, k, dt) => {
    const { type, dir, speed, dur } = s.v,
      p = s.root.position,
      left = Math.min(dt, dur - (t - dt)); // no further than it was asked to go
    if (left > 0) {
      p.x += dir.x * speed * left;
      p.y += dir.y * speed * left;
      p.z += dir.z * speed * left;
      ride(s, dt);
      s.root.updateMatrixWorld();
      FLY[type](s, t, 1);
      trail(s, type, p.x, p.y, p.z, dt);
      return;
    }
    if (!s.v.broke) bang(type, p.x, p.y, p.z, 1);
    s.v.broke = true;
    BREAK[type](s, at(t, dur, END), 1);
  },
  { randoms: 9 },
);
function fly(where, type, pos, dir, speed, dur) {
  const g = floor(pos.x, pos.z),
    s = start(flight, where, dur + END, pos.x, Math.max(g, pos.y) + 1, pos.z);
  s.root.rotation.y = Math.atan2(dir.x, dir.z);
  Object.assign(s.v, { type, speed, dur, g, puff: 0.05, broke: false, mid: 0 });
  s.v.dir = { x: dir.x, y: dir.y || 0, z: dir.z }; // a copy: callers reuse their vectors
  return s.root;
}
/** 1. A crescent of wind that flies along dir. */
export const spawnWindBlade = (scene, pos, dir, speed = 18, dur = 0.75) =>
  fly(scene, 'windblade', pos, dir, speed, dur);
/** 7. type: 'fireball', 'icebolt' or 'orb'. */
export const spawnProjectile = (scene, type, pos, dir, speed = 16, dur = 1.2) =>
  fly(scene, type === 'fireball' || type === 'icebolt' ? type : 'orb', pos, dir, speed, dur);

/* ───────── meshes for shoot({ mesh }) ───────── */
// The handle is moved, turned and at last removed by combat.js. The effect follows it, and breaks where it was removed
const shots = effect(
  'shotMesh',
  32,
  (s, t) => {
    const { type, size, dead } = s.v;
    if (dead < 0) FLY[type](s, t, size);
    else BREAK[type](s, dead / END, size);
  },
  { randoms: 9 },
);
shots.shot = (s, dt) => {
  const v = s.v,
    e = v.m.elements;
  if (v.dead >= 0) {
    v.dead += dt;
    if (v.dead < END) return drawFrom(v.m);
    free(s);
    return null;
  }
  if (s.root.parent) {
    s.root.updateWorldMatrix(true, false);
    v.m.copy(s.root.matrixWorld);
    v.flown = true;
    trail(s, v.type, e[12], e[13], e[14], dt);
    return drawFrom(v.m);
  }
  if (v.flown) {
    v.dead = 0;
    bang(v.type, e[12], e[13], e[14], v.size);
    return drawFrom(v.m);
  }
  // made but not thrown yet
  s.t = 0;
  if ((v.wait += dt) > 2) free(s);
  return null;
};
/** An object facing +z for combat.js shoot({ mesh }). type: 'windblade', 'fireball', 'icebolt' or 'orb'. */
export function shotMesh(type, size = 1) {
  const s = take(shots, 1);
  s.v.m ??= s.root.matrixWorld.clone();
  Object.assign(s.v, { type: FLY[type] ? type : 'orb', size, dead: -1, flown: false, wait: 0 });
  s.v.puff = 0.05;
  s.v.mid = -0.62; // shoot() hits round the handle, so the edge is only a little ahead of it
  return s.root;
}

/* ───────── 14. boomerang ───────── */
const boomerang = effect('boomerang', 6, (s, t, k) => {
  const { dir, far, from, ref } = s.v,
    p = s.root.position,
    home = smooth(at(k, 0.35, 0.65)), // comes back to where its owner is by then, without a jump half-way
    d = far * Math.sin(k * Math.PI),
    x = mix(from.x, ref.x, home) + dir.x * d,
    z = mix(from.z, ref.z, home) + dir.z * d,
    b = back(at(t, 0, 0.14)) * (1 - 0.7 * at(k, 0.94, 0.06)),
    lean = 0.35 * Math.cos(k * Math.PI);
  p.set(x, Math.max(floor(x, z), mix(from.y, ref.y, home)) + 1, z);
  s.root.updateMatrixWorld();
  put(CHAKRAM, 0, 0, 0, lean, -t * 24, 0, 0.78 * b, 0.95 * b, 0.78 * b, 0xffcf52, 0.4);
  const turn = Math.cos(k * Math.PI) >= 0 ? 0 : Math.PI;
  for (let i = 1; i < 4; i++)
    put(
      GHOST,
      0,
      0,
      (turn ? 1 : -1) * i * 0.3 * Math.abs(Math.cos(k * Math.PI)) - (turn ? -0.1 : 0.1),
      0,
      turn - t * 3 * i * 0.1,
      0,
      (0.72 - i * 0.1) * b,
      0.4,
      (0.72 - i * 0.1) * b,
      0xffe9a0,
      0.6,
      0.7 - i * 0.18,
    );
});
/** 14. Out to maxDist and back. originRef may be a live position: it returns to wherever that is. */
export function spawnBoomerang(scene, originRef, dir, maxDist = 9, dur = 1.1) {
  const { x, y, z } = originRef,
    s = start(boomerang, scene, dur, x, Math.max(floor(x, z), y) + 1, z);
  s.root.rotation.y = Math.atan2(dir.x, dir.z);
  s.v.from = { x, y, z };
  s.v.ref = originRef;
  s.v.dir = { x: dir.x, z: dir.z };
  s.v.far = maxDist;
  return s.root;
}
