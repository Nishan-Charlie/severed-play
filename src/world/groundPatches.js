/* What lies on the ground of a chamber: the ailment patches (bog pools, mud, snow drifts, embers) and rain puddles.
   Pure and seeded: give layGround() a site (which half-metre cells are open floor, where the bogs and trails are) and a
   seed, and it lays the same ground every time. world/groundLayout.js builds the site from the current chamber and keeps
   the result; combat/status.js reads the ailments, world/chunks.js paints the water and src/surface/ draws it.

   Things go where the land would put them, not where a dice roll per cell lands:
     pool    standing water gathers at the foot of walls and ledges, by bog blocks and on trails; long side along the wall
     mud     on the rim of a pool, or on a trail or by a bog
     drift   snow piles against walls and blocks, on the side the chamber's wind blows away from
     embers  out in the open and well apart
     puddle  small rain puddles where water gathers, often two or three together
   Nothing spills over a wall, ledge, ramp, chasm or bog edge, covers a door or a jar, or overlaps another patch (mud may
   lap the rim of its pool). Counts are per 1000 m² of open floor, so a small chamber gets fewer. Imports nothing. */

/* per area: n patches per 1000 m² of open floor, r the size range (m), ail the ailment it builds and rate how fast.
   Rain puddles come from the area's `puddle` in world/regions.js. */
export const GROUND = {
  'Mire of Lanterns': {
    pool: { n: 1.3, r: [1.5, 2.3], ail: 'disease', rate: 26 },
    mud: { n: 1.5, r: [1.1, 1.8], ail: 'slow', rate: 50 },
  },
  'Ember Fields': { embers: { n: 2.4, r: [1.3, 2.1], ail: 'burn', rate: 34 } },
  'Burnt Chapel': { embers: { n: 1.2, r: [1.3, 2.1], ail: 'burn', rate: 30 } },
  'Frost Hollow': { drift: { n: 2.6, r: [1.5, 2.3], ail: 'frost', rate: 14 } },
};
// laid in this order; gap: clear metres to any other patch; long: how stretched the shape may get (1 = round)
const KINDS = [
  ['pool', { gap: 2.5, long: 1.7 }],
  ['mud', { gap: 1, long: 1.4 }],
  ['drift', { gap: 2, long: 2.1 }],
  ['embers', { gap: 5, long: 1.15 }],
  ['puddle', { gap: 0.8, long: 1.6 }],
];
const MAX = 14; // per kind

export const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const h2 = (i, j, s) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// soft 0..1 noise with blobs about 12 m across: some corners of a chamber are wetter than others
const wetness = (x, z, s) => {
  const u = x / 12,
    v = z / 12,
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    p = a * a * (3 - 2 * a),
    q = b * b * (3 - 2 * b),
    c = (di, dj) => h2(i + di, j + dj, s);
  return (c(0, 0) * (1 - p) + c(1, 0) * p) * (1 - q) + (c(0, 1) * (1 - p) + c(1, 1) * p) * q;
};

/** metres from each cell to the nearest closed cell (two-pass chamfer); cells off the grid count as closed */
export function distField(open, n, cell) {
  const D = new Float32Array(n * n),
    a = cell,
    b = cell * Math.SQRT2,
    at = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : D[i + j * n]);
  for (let k = 0; k < n * n; k++) D[k] = open[k] ? 1e9 : 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + j * n;
      if (D[k])
        D[k] = Math.min(
          D[k],
          at(i - 1, j) + a,
          at(i, j - 1) + a,
          at(i - 1, j - 1) + b,
          at(i + 1, j - 1) + b,
        );
    }
  for (let j = n - 1; j >= 0; j--)
    for (let i = n - 1; i >= 0; i--) {
      const k = i + j * n;
      if (D[k])
        D[k] = Math.min(
          D[k],
          at(i + 1, j) + a,
          at(i, j + 1) + a,
          at(i + 1, j + 1) + b,
          at(i - 1, j + 1) + b,
        );
    }
  return D;
}

/** is (x, z) inside patch q? s scales the outline (the drawn edge sits at about 0.9) */
export function inside(q, x, z, s = 0.9) {
  const dx = x - q.x,
    dz = z - q.z,
    c = Math.cos(q.ro),
    n = Math.sin(q.ro),
    u = (dx * c + dz * n) / q.rx,
    w = (dz * c - dx * n) / q.rz;
  return u * u + w * w < s * s;
}

/**
 * Lay the ground. site: { x0, z0, n, cell, open: Uint8Array n*n (1 = open floor), bogs: [{x,z}], keep: [{x,z,r}],
 * trail?: (x,z) => 0..1, wind: angle the wind blows toward }. spec: { pool|mud|drift|embers|puddle: { n, r, ail?, rate? } }.
 * Returns [{ k, x, z, rx, rz, ro, ail?, rate? }]: an ellipse with its long side rx along the direction (cos ro, sin ro).
 */
export function layGround(site, spec, seed) {
  const { x0, z0, n, cell, open } = site,
    out = [];
  let area = 0;
  for (let k = 0; k < n * n; k++) area += open[k];
  area *= cell * cell;
  if (area < 40) return out;
  const R = rng(seed | 0),
    D = distField(open, n, cell),
    free = (x, z) => {
      const i = Math.floor((x - x0) / cell),
        j = Math.floor((z - z0) / cell);
      return i < 0 || j < 0 || i >= n || j >= n ? 0 : D[i + j * n];
    },
    wx = Math.cos(site.wind || 0),
    wz = Math.sin(site.wind || 0);

  // candidates: one jittered point per square metre of open floor, with what the land is like there
  const C = [];
  for (let j = 0; j < n; j += 2)
    for (let i = 0; i < n; i += 2) {
      if (!open[i + j * n]) continue;
      const x = x0 + (i + 1 + (R() - 0.5) * 1.6) * cell,
        z = z0 + (j + 1 + (R() - 0.5) * 1.6) * cell,
        f = free(x, z);
      if (f < 0.4) continue;
      const gx = free(x + cell, z) - free(x - cell, z),
        gz = free(x, z + cell) - free(x, z - cell),
        gl = Math.hypot(gx, gz) || 1;
      let bog = 99;
      for (const b of site.bogs || []) bog = Math.min(bog, Math.hypot(b.x - x, b.z - z));
      C.push({
        x,
        z,
        f,
        ax: gx / gl, // away from the nearest wall
        az: gz / gl,
        bog: Math.exp(-bog / 5),
        trail: site.trail ? site.trail(x, z) : 0,
        wet: wetness(x, z, seed + 5),
      });
    }

  const fits = (x, z, rx, rz, ro) => {
    if (free(x, z) < Math.min(rx, rz) * 0.6 + 0.2) return false;
    const c = Math.cos(ro),
      s = Math.sin(ro);
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * Math.PI * 2,
        u = Math.cos(t) * rx * 1.08,
        w = Math.sin(t) * rz * 1.08;
      if (free(x + u * c - w * s, z + u * s + w * c) < 0.25) return false;
    }
    for (const q of site.keep || [])
      if (Math.hypot(q.x - x, q.z - z) < q.r + Math.max(rx, rz)) return false;
    return true;
  };
  const clear = (x, z, rx, rz, k, gap) => {
    const r = Math.max(rx, rz) * 0.9;
    for (const q of out) {
      const d = Math.hypot(q.x - x, q.z - z),
        rq = Math.max(q.rx, q.rz) * 0.9,
        rim = (k === 'mud' && q.k === 'pool') || (k === 'pool' && q.k === 'mud');
      if (d < (rim ? rq * 0.8 : rq + r + Math.max(gap, KG[q.k]))) return false;
    }
    return true;
  };
  const KG = Object.fromEntries(KINDS.map(([k, o]) => [k, o.gap]));
  const hug = (c, rz) => Math.exp(-(((c.f - rz - 0.45) / 0.7) ** 2)); // how snugly a patch of half-width rz sits on a wall
  const rim = (c, r) => {
    let s = 0;
    for (const q of out)
      if (q.k === 'pool') {
        const d = Math.hypot(q.x - c.x, q.z - c.z) - (Math.max(q.rx, q.rz) * 0.85 + r * 0.45);
        s = Math.max(s, Math.exp(-((d / 0.8) ** 2)));
      }
    return s;
  };
  const near = (c, k, a, b) =>
    out.some(
      (q) => q.k === k && Math.abs(Math.hypot(q.x - c.x, q.z - c.z) - (a + b) / 2) < (b - a) / 2,
    );
  const score = {
    pool: (c, rz) => hug(c, rz) + 0.9 * c.bog + 0.5 * c.trail + 0.7 * c.wet,
    mud: (c, rz) => 1.6 * rim(c, rz) + 0.5 * c.trail + 0.6 * c.bog + 0.3 * c.wet,
    drift: (c, rz) => hug(c, rz) * (0.2 + 0.8 * Math.max(0, c.ax * wx + c.az * wz)),
    embers: (c, rz) => Math.min(1, (c.f - rz) / 4),
    puddle: (c, rz) =>
      0.6 * hug(c, rz) +
      0.5 * c.bog +
      0.8 * c.trail +
      0.9 * c.wet +
      (near(c, 'puddle', 1.8, 3.6) ? 0.6 : 0),
  };

  for (const [k, o] of KINDS) {
    const S = spec[k];
    if (!S) continue;
    const want = Math.min(MAX, Math.floor((S.n * area) / 1000 + R()));
    for (let m = 0; m < want; m++) {
      const b = S.r[0] + R() * (S.r[1] - S.r[0]),
        l = 1 + R() * (o.long - 1),
        rx = b * Math.sqrt(l),
        rz = b / Math.sqrt(l),
        noise = k === 'embers' ? 1 : 0.35,
        ranked = C.map((c) => [score[k](c, rz) + R() * noise, c]).sort((p, q) => q[0] - p[0]);
      let put = null;
      for (const [, c] of ranked) {
        // a patch by a wall lies along it; out in the open it lies any way
        const ro = c.f < rx + 1.2 ? Math.atan2(c.ax, -c.az) : R() * Math.PI;
        if (fits(c.x, c.z, rx, rz, ro) && clear(c.x, c.z, rx, rz, k, o.gap)) {
          put = { k, x: c.x, z: c.z, rx, rz, ro };
          break;
        }
      }
      if (!put) break;
      if (S.ail) Object.assign(put, { ail: S.ail, rate: S.rate });
      out.push(put);
    }
  }
  return out;
}
