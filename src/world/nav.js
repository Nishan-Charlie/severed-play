// Navigation: half-metre grids in a window that travels with the player, a flow field toward the hero, line of sight, spawn spots.
import { TAU, rnd, dist } from '../core/core.js';
import { extras } from './worldPhysics.js';
import { props } from './debris.js';
import { bound, flat } from './stage.js';
import { chunks } from './chunks.js';
import { lamps } from './daylight.js';

/* ── navigation: half-metre grids in a window that travels with the player.
   nav leaves room for a body, fine is the bare stone for sight and shots ── */
const N = 208,
  W2 = 52,
  nav = new Uint8Array(N * N),
  fine = new Uint8Array(N * N),
  flow = new Uint16Array(N * N),
  queue = new Int32Array(N * N);
let ox = -W2,
  oz = -W2;
const centreNav = (x, z) => {
  ox = Math.round(x) - W2;
  oz = Math.round(z) - W2;
};
const mask = new Uint8Array(N * N); // mask: 1 = too close to the edge or outside the floor for a body, 2 = outside for sight and shots

const cx_ = (x) => Math.floor((x - ox) * 2),
  cz_ = (z) => Math.floor((z - oz) * 2),
  inW = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
const inWall = (w, x, z, e) => Math.abs(x - w.x) < w.w / 2 + e && Math.abs(z - w.z) < w.d / 2 + e;
export function raster() {
  nav.fill(0);
  fine.fill(0);
  const walls = [],
    round = props.filter((p) => p.pillar).map((p) => ({ x: p.x, z: p.z, r: p.r }));
  for (const c of chunks.values()) {
    walls.push(...c.walls);
    round.push(...c.rocks);
  }
  for (const l of lamps) round.push({ x: l.x, z: l.z, r: 0.5 });
  for (const e of extras) if (e.nav) round.push(e);
  const put = (g, e) => {
    const box = (x0, x1, z0, z1, f) => {
      for (let j = Math.max(0, cz_(z0)); j <= Math.min(N - 1, cz_(z1)); j++)
        for (let i = Math.max(0, cx_(x0)); i <= Math.min(N - 1, cx_(x1)); i++)
          if (f((i + 0.5) / 2 + ox, (j + 0.5) / 2 + oz)) g[j * N + i] = 1;
    };
    for (const w of walls)
      box(w.x - w.w / 2 - e, w.x + w.w / 2 + e, w.z - w.d / 2 - e, w.z + w.d / 2 + e, (x, z) =>
        inWall(w, x, z, e),
      );
    for (const w of round)
      box(
        w.x - w.r - e,
        w.x + w.r + e,
        w.z - w.r - e,
        w.z + w.r + e,
        (x, z) => Math.hypot(x - w.x, z - w.z) < w.r + e,
      );
  };
  put(nav, 0.42);
  put(fine, 0);
  if (bound)
    for (let i = 0; i < N * N; i++) {
      const m = mask[i];
      if (m & 1) nav[i] = 1;
      if (m & 2) fine[i] = 1;
    }
}
export const solid = (x, z) => {
  const i = cx_(x),
    j = cz_(z);
  return !inW(i, j) || fine[j * N + i] === 1;
};
export const open = (x, z) => {
  const i = cx_(x),
    j = cz_(z);
  return inW(i, j) && !nav[j * N + i];
};
export function los(a, b) {
  const d = dist(a, b),
    n = Math.ceil(d / 0.35);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    if (solid(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false;
  }
  return true;
}
export function reflow(x, z) {
  flow.fill(65535);
  const i0 = cx_(x),
    j0 = cz_(z);
  if (!inW(i0, j0)) return;
  let h = 0,
    t = 0;
  const s = j0 * N + i0;
  flow[s] = 0;
  queue[t++] = s;
  while (h < t) {
    const c = queue[h++],
      i = c % N,
      v = flow[c] + 1;
    for (const n of [c - 1, c + 1, c - N, c + N]) {
      if (n < 0 || n >= N * N || Math.abs((n % N) - i) > 1 || flow[n] <= v) continue;
      if (nav[n]) {
        // tight against a wall: walkable near the player, costly elsewhere
        if (fine[n]) continue;
        if (v > 5) {
          flow[n] = Math.min(flow[n], v + 4);
          continue;
        }
      }
      flow[n] = v;
      queue[t++] = n;
    }
  }
}
export const steps = (x, z) => {
  const i = cx_(x),
    j = cz_(z);
  return inW(i, j) ? flow[j * N + i] : 65535;
};
export function toward(p) {
  const i = cx_(p.x),
    j = cz_(p.z),
    here = inW(i, j) && nav[j * N + i];
  let best = 1e9,
    bx = 0,
    bz = 0;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue;
      const x = i + a,
        y = j + b;
      if (!inW(x, y)) continue;
      if (a && b && (flow[j * N + x] === 65535 || flow[y * N + i] === 65535)) continue;
      if (!here && nav[y * N + x] && flow[y * N + x] > 5) continue;
      const v = flow[y * N + x] + (a && b ? 0.4 : 0);
      if (v < best) {
        best = v;
        bx = (x + 0.5) / 2 + ox - p.x;
        bz = (y + 0.5) / 2 + oz - p.z;
      }
    }
  const l = Math.hypot(bx, bz) || 1;
  return { x: bx / l, z: bz / l };
}
// somewhere reachable, between two distances from p, optionally toward an angle
export function spotNear(p, min, max, ang = null, width = 0.8, edge = 0) {
  reflow(p.x, p.z);
  const B = bound && !bound.arena ? bound : null;
  for (let i = 0; i < 760; i++) {
    const f = Math.max(0, i - 500) / 260,
      lo = min * (1 - f),
      hi = max * (1 + f * 0.6),
      a = ang === null || i >= 500 ? rnd(TAU) : ang + rnd(-width, width) * (1 + i / 90),
      d = rnd(lo, hi),
      x = p.x + Math.sin(a) * d,
      z = p.z + Math.cos(a) * d;
    if (
      steps(x, z) < hi * 3.6 &&
      flat(x, z) &&
      [0, 1, 2, 3].every((k) => open(x + Math.sin(k * 1.57) * 1.3, z + Math.cos(k * 1.57) * 1.3)) &&
      (!edge || !B || i >= 380 || B.depth(x, z) < edge)
    )
      return { x, z };
  }
  if (bound)
    for (let i = 0; i < 200; i++) {
      const q = bound.at(rnd(bound.per)),
        d = 3 + rnd(6),
        x = q.x - q.nx * d,
        z = q.z - q.nz * d;
      if (open(x, z) && flat(x, z)) return { x, z };
    }
  return { x: p.x, z: p.z };
}
export const campSpots = (n, from) => [...Array(n)].map(() => spotNear(from, 13, 24));

export { mask, centreNav, N, oz, ox, cz_, cx_, inWall, W2 };
