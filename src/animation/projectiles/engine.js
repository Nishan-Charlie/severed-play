// What draws the skill effects. Every shape is one instanced mesh, built at start-up and shared by all effects, so any
// number of effects costs at most two draw calls per shape in use and nothing is built, compiled or added in a fight.
// An effect is a handle (an empty Object3D in the scene that callers may move or remove) and a draw function that
// places the shapes again each frame.
import { THREE, TAU, clamp, toon, ink, scene } from '../../core/core.js';
import { layers } from '../../effects/fx.js';
import { groundAt } from '../../world/world.js';

/* ───────── one material for everything: cel shaded, with glow and see-through per piece ───────── */
// see-through is a screen of dots, as scenery in front of the hero is, so nothing needs sorting or blending
const paint = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
paint.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 look;varying vec2 vLook;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook=look;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vLook;')
    .replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif(vLook.y<.99){vec2 q=mod(floor(gl_FragCoord.xy),4.),h=mod(q,2.),b=floor(q*.5);if(vLook.y<=(4.*mod(2.*h.x+3.*h.y,4.)+mod(2.*b.x+3.*b.y,4.)+.5)/16.)discard;}',
    )
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vLook.x;',
    );
};
// Flat pieces on the floor: drawn after the ground and pulled about 10 cm towards the camera, so a tile standing a little
// proud does not cut them, and leaving no depth, so that enemy warning shapes are still drawn over them
const floorPaint = paint.clone();
floorPaint.onBeforeCompile = paint.onBeforeCompile;
floorPaint.depthWrite = false;
floorPaint.polygonOffset = true;
floorPaint.polygonOffsetUnits = -1300;

const parts = [];
/** A shape effects can draw: `geo` from weld(), `max` pieces a frame at most, with an ink outline or not; `flat` for one that lies on the floor. */
export function part(geo, max, outline = true, flat = false) {
  const m = new THREE.InstancedMesh(geo, flat ? floorPaint : paint, max),
    look = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2);
  geo.setAttribute('look', look);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  const list = [m];
  if (outline) {
    const l = new THREE.InstancedMesh(geo, ink, max);
    l.instanceMatrix = m.instanceMatrix;
    list.push(l);
  }
  for (const o of list) {
    o.frustumCulled = false;
    o.renderOrder = flat ? 1 : 2; // standing pieces after the flat ones, or those would cover their feet
    o.visible = false;
    o.count = 0;
    scene.add(o);
  }
  const buffers = [m.instanceMatrix, m.instanceColor, look];
  for (const b of buffers) b.setUsage(THREE.DynamicDrawUsage);
  const p = { m, list, buffers, look: look.array, n: 0, max };
  parts.push(p);
  return p;
}

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  A = new THREE.Vector3(),
  S = new THREE.Vector3(),
  colours = new Map(); // turning a hex number into light is slow, so each is done once
const remember = (hex) => {
  const c = new THREE.Color(hex);
  colours.set(hex, c);
  return c;
};
let base = M; // the matrix of the effect being drawn
/** Draw one piece, placed relative to the effect. Turns run Y, X, Z. glow: 0 lit, 1 bright.
 * seen: 1 solid to 0 gone, only for shapes without an outline (the outline would stay). */
export function put(p, x, y, z, rx, ry, rz, sx, sy, sz, color, glow = 0, seen = 1) {
  if (p.n >= p.max || seen <= 0.03 || Math.max(sx, sz) < 0.02) return;
  const i = p.n++;
  E.set(rx, ry, rz, 'YXZ');
  M.compose(A.set(x, y, z), Q.setFromEuler(E), S.set(sx, Math.max(sy, 0.001), sz));
  M.multiplyMatrices(base, M);
  M.toArray(p.m.instanceMatrix.array, i * 16);
  const c = color.isColor ? color : colours.get(color) || remember(color),
    rgb = p.m.instanceColor.array;
  rgb[i * 3] = c.r;
  rgb[i * 3 + 1] = c.g;
  rgb[i * 3 + 2] = c.b;
  p.look[i * 2] = glow;
  p.look[i * 2 + 1] = seen;
}

// Pieces placed between nest() and unnest() move together, as the fingers of a hand do
const N = new THREE.Matrix4();
let under = null;
export function nest(x, y, z, rx, ry, rz, size) {
  under = base;
  E.set(rx, ry, rz, 'YXZ');
  N.compose(A.set(x, y, z), Q.setFromEuler(E), S.set(size, size, size));
  base = N.premultiply(under);
}
export function unnest() {
  base = under;
}
/** A piece that is 1 tall, stretched from one point to another. */
export function limb(p, x0, y0, z0, x1, y1, z1, w, color, glow) {
  const dx = x1 - x0,
    dy = y1 - y0,
    dz = z1 - z0,
    l = Math.hypot(dx, dy, dz) || 0.01;
  put(p, x0, y0, z0, Math.acos(dy / l), Math.atan2(dx, dz), 0, w, l, w, color, glow);
}
const T = new THREE.Color(),
  T2 = new THREE.Color();
/** A colour between two others, for put(); it is only good until the next call. */
export const tint = (a, b, k) => T.set(a).lerp(T2.set(b), k);

/* ───────── effects ───────── */
const kinds = [];
const newSlot = (kind) => ({
  kind,
  root: new THREE.Object3D(),
  on: false,
  t: 0,
  dur: 1,
  used: 0, // when it was last started: the oldest one is taken first
  r: new Float32Array(kind.randoms), // numbers from 0 to 1, drawn once per effect
  y: new Float32Array(kind.grounds), // ground heights under its pieces
  v: {}, // whatever its spawn function sets
  last: 0,
});
/** cap: how many at once. draw(s, t, k, dt) places the pieces: t in seconds, k from 0 to 1. */
export function effect(name, cap, draw, { randoms = 0, grounds = 0 } = {}) {
  const kind = { name, cap, draw, randoms, grounds, slots: [] };
  for (let i = 0; i < cap; i++) kind.slots.push(newSlot(kind));
  kinds.push(kind);
  return kind;
}
let clock = 0,
  busy = 0;
const oldest = (l, on) => {
  let b = null;
  for (const s of l) if (s.on === on && (!b || s.used < b.used)) b = s;
  return b;
};
export function take(kind, dur) {
  let s = oldest(kind.slots, false);
  if (!s) {
    s = oldest(kind.slots, true);
    s.root.removeFromParent();
    s.root = new THREE.Object3D(); // whoever holds the old handle must not move the new effect
    busy--;
  }
  s.on = true;
  busy++;
  s.t = 0;
  s.last = 0;
  s.dur = Math.max(0.05, dur);
  s.used = ++clock;
  for (let i = 0; i < s.r.length; i++) s.r[i] = Math.random();
  s.root.position.set(0, 0, 0);
  s.root.rotation.set(0, 0, 0);
  s.root.scale.set(1, 1, 1);
  return s;
}
export function free(s) {
  if (!s.on) return;
  s.on = false;
  busy--;
  s.root.removeFromParent();
}
/** Start an effect: a handle at x, y, z in `where`, turned to yaw. Set what it needs on the result's v. */
export function start(kind, where, dur, x, y, z, yaw = 0) {
  const s = take(kind, dur);
  s.root.position.set(x, y, z);
  s.root.rotation.y = yaw;
  where.add(s.root);
  return s;
}
/** Is it time, once, for the thing that happens at second `at`? */
export const passed = (s, at) => s.last < at && s.t >= at;

let drawn = false;
export function stepSkillsFx(dt) {
  if (!busy && !drawn) return;
  for (const p of parts) p.n = 0;
  if (busy)
    for (const kind of kinds)
      for (const s of kind.slots) {
        if (!s.on) continue;
        s.t += dt;
        if (kind.shot) {
          if (!kind.shot(s, dt)) continue;
        } else if (s.t >= s.dur || !s.root.parent) {
          free(s);
          continue;
        } else {
          s.root.updateWorldMatrix(true, false);
          base = s.root.matrixWorld;
        }
        kind.draw(s, s.t, clamp(s.t / s.dur, 0, 1), dt);
        s.last = s.t;
      }
  drawn = false;
  for (const p of parts) {
    for (const o of p.list) {
      o.count = p.n;
      o.visible = p.n > 0;
    }
    if (!p.n) continue;
    drawn = true;
    for (const b of p.buffers) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, p.n * b.itemSize);
      b.needsUpdate = true;
    }
  }
}
export const drawFrom = (matrix) => (base = matrix);
/** Everything gone at once: a new chamber or run. */
export function clearSkillsFx() {
  for (const kind of kinds) for (const s of kind.slots) free(s);
  stepSkillsFx(0);
}
/** For tests: how many run now, of each kind. */
export const skillsFxCount = () =>
  Object.fromEntries(kinds.map((k) => [k.name, k.slots.filter((s) => s.on).length]));
export const skillsFxCaps = () => Object.fromEntries(kinds.map((k) => [k.name, k.cap]));

// one of each shape in the start-up picture, so its shader and buffers are ready before the first fight
layers.push({
  step: stepSkillsFx,
  warm() {
    base = scene.matrixWorld;
    for (const p of parts) {
      p.n = 0;
      put(p, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0xffffff, 0, 0.5);
      for (const o of p.list) {
        o.count = 1;
        o.visible = true;
      }
      for (const b of p.buffers) b.needsUpdate = true;
    }
    drawn = true;
    return () => stepSkillsFx(0);
  },
});

/* ───────── movement curves, 0 to 1 ───────── */
export const at = (t, from, len) => clamp((t - from) / len, 0, 1),
  out = (k) => 1 - (1 - k) ** 3,
  inn = (k) => k * k * k,
  smooth = (k) => k * k * (3 - 2 * k),
  back = (k, o = 1.9) => 1 + (o + 1) * (k - 1) ** 3 + o * (k - 1) ** 2, // passes 1, then settles
  mix = (a, b, k) => a + (b - a) * k;
/** The ground here, or the caller's own height when that is higher (a jump). */
export const floor = (x, z, y = -99) => Math.max(groundAt(x, z), y);
/** Carries a flying effect over ledges: up quickly, so it never sinks into the ground, and down smoothly. */
export function ride(s, dt) {
  const p = s.root.position,
    g = groundAt(p.x, p.z),
    was = s.v.g,
    n =
      g > was
        ? Math.max(g - 0.4, mix(was, g, Math.min(1, 20 * dt)))
        : mix(was, g, Math.min(1, 9 * dt));
  p.y += n - was;
  s.v.g = n;
}
/** Remember the ground under piece i, which stands at x, z from the middle, turned as the effect is. */
export function stand(s, i, x, z) {
  const p = s.root.position,
    c = Math.cos(s.root.rotation.y),
    n = Math.sin(s.root.rotation.y);
  s.y[i] = groundAt(p.x + x * c + z * n, p.z - x * n + z * c) - p.y;
}
/** Start an effect lying on the ground at pos. */
export const lay = (kind, scene, dur, pos) =>
  start(kind, scene, dur, pos.x, floor(pos.x, pos.z), pos.z);
/** Height of the lowest flat piece: over the ground, and under the enemies' warning shapes, which lie at 0.045. */
export const LOW = 0.022;
// bits thrown out and falling back: v0 up, far out, over `len` seconds
export function chips(s, shape, n, t, len, from, far, up, size, color, glow = 0) {
  if (t <= 0 || t >= len) return;
  for (let i = 0; i < n; i++) {
    const q = s.r[i],
      q2 = s.r[(i * 5 + 3) % s.r.length],
      a = ((i + q * 0.7) / n) * TAU,
      r = from + far * (0.5 + 0.5 * q2) * out(t / len),
      y = up * (0.6 + 0.6 * q) * t - 9 * t * t,
      w = size * (0.6 + 0.7 * q2) * Math.min(1, 3 * (1 - t / len));
    put(
      shape,
      Math.cos(a) * r,
      Math.max(0.05, y),
      Math.sin(a) * r,
      t * 9 * q,
      -a,
      t * 7 * q2,
      w,
      w,
      w,
      color,
      glow,
    );
  }
}
