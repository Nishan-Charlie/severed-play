// Deterministic noise: the same seed always grows the same world. Trails, and which biome a point is in.
import { clamp } from '../core/core.js';
import { SEED, REGION } from './stage.js';

const hash = (x, z, s = 0) => {
  let h =
    Math.imul(x | 0, 374761393) ^
    Math.imul(z | 0, 668265263) ^
    Math.imul((s + SEED) | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, z, s) => {
  const i = Math.floor(x),
    j = Math.floor(z);
  let a = x - i,
    b = z - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  const p = hash(i, j, s),
    q = hash(i + 1, j, s),
    r = hash(i, j + 1, s),
    t = hash(i + 1, j + 1, s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
};
const smooth = (a, b, v) => {
  v = clamp((v - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
// winding trails follow a contour line of the noise, so they join up across the whole world
const trail = (x, z) =>
  1 -
  smooth(
    0.034,
    0.062,
    Math.abs(noise(x / 36, z / 36, 11) * 0.72 + noise(x / 15, z / 15, 12) * 0.28 - 0.5),
  );
const biomeAt = (x, z) => {
  if (REGION >= 0) return [0, 1, 2].map((i) => +(i === REGION));
  const near = smooth(40, 120, Math.hypot(x, z)),
    v = (noise(x / 150, z / 150, 21) * 0.75 + noise(x / 60, z / 60, 22) * 0.25) * 3.6 - 0.4,
    k = 0.3 + (v - 0.3) * near,
    a = 1 - smooth(0.8, 1.2, k),
    c = smooth(1.75, 2.15, k);
  return [a, Math.max(0, 1 - a - c), c];
};
export const biomeIndex = (x, z) => {
  const b = biomeAt(x, z);
  return b.indexOf(Math.max(...b));
};

export { hash, trail, biomeAt };
