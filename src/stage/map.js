// One open stage as a height map (docs/planning/GAME_DESIGN.md, "The map"): a mountain, a hill, a mesa, islands and climbs in the sea.
// Pure data and seeded, so the same seed always gives the same stage and tests/stage.mjs can check many without a browser.
// One height for every spot: no caves and nothing to walk under. The ground is drawn (ground.js) and walked on (walk.js) from these
// same triangles, so feet always meet what is seen. Land starts at BASE, high above 0, so that anything given a height near 0 can be
// told apart and lifted onto the ground (lift() in core/state.js).
export const HALF = 90, // the map reaches this far from its middle, in metres
  N = HALF * 2 + 1, // one height a metre
  BASE = 20,
  SEA = 8, // the water
  DEEP = 4, // heights out at sea
  STEEP = 0.8; // ground steeper than this (rise over run) cannot be walked up, only jumped onto
const LEDGE = 1.1, // one climb: a little under the highest a jump clears (1.3 m)
  TIER = 5; // from one level of the mountain to the next

const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** true when a square's triangles meet along the diagonal from (1,0) to (0,1), not from (0,0) to (1,1) */
export const cut = (p, q, s, w) => Math.abs(q - s) < Math.abs(p - w);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;

/** seed → { h, ground(x,z), slope(x,z,out), land(x,z), at: named places, lamps, seed } */
export function makeMap(seed) {
  const r = rng(seed),
    flip = r() < 0.5 ? -1 : 1, // the same stage mirrored is a different stage to run
    jit = (v) => (r() * 2 - 1) * v,
    lat = new Float32Array(4096).map(() => r());
  // smooth noise, 0 to 1, about `w` metres from one rise to the next
  const noise = (x, z, w, k) => {
    x = x / w + 100 + k * 17;
    z = z / w + 100 + k * 31;
    const i = Math.floor(x),
      j = Math.floor(z),
      a = ss(0, 1, x - i),
      b = ss(0, 1, z - j),
      v = (p, q) => lat[((p * 73 + q * 151) & 4095) >>> 0];
    return mix(mix(v(i, j), v(i + 1, j), a), mix(v(i, j + 1), v(i + 1, j + 1), a), b);
  };

  // places, before mirroring. The mountain stands in the north: the camera looks north, so it is always in view and never in the way
  const M = { x: jit(4), z: -44 + jit(2), R: [32, 25, 18, 11] }, // how far out each level reaches
    hill = { x: -30 + jit(3), z: 24 + jit(3), r: 20, h: 7 },
    mesa = { x: 33 + jit(2), z: 28 + jit(2), r: 9.5, h: LEDGE * 4 },
    hosts = [
      { x: 25 + jit(2), z: 2 + jit(2) },
      { x: -37 + jit(2), z: -11 + jit(1.5) },
      { x: 2 + jit(3), z: 44 + jit(2) },
    ],
    start = { x: -4 + jit(3), z: 14 + jit(2) },
    gate = { x: -51 + jit(1), z: 5 + jit(2) };
  // the long slope: straight off the summit to the coast, ending in a jump
  const S = { a: 0.61 + jit(0.03), r0: 11.5, r1: 62, w: 3.6, drop: 17.6 };
  S.dx = Math.cos(S.a);
  S.dz = Math.sin(S.a);
  const slopeH = (u) =>
    u > S.r1 - 5
      ? BASE + TIER * 4 - S.drop + ss(S.r1 - 5, S.r1, u) * 0.5 // a flat run and a small lip at the end
      : BASE + TIER * 4 - (S.drop * clamp(u - S.r0, 0, 1e9)) / (S.r1 - 5 - S.r0);
  const GAP = 8.6,
    out = (d) => ({ x: M.x + S.dx * d, z: M.z + S.dz * d }),
    east = { ...out(S.r1 + GAP + 10), r: 10 },
    wa = 2.42 + jit(0.12),
    west = { x: Math.cos(wa) * 77, z: Math.sin(wa) * 77, r: 9.5 };

  const coast = (x, z) => {
    const a = Math.atan2(z, x);
    let d =
      61 +
      5 * (noise(Math.cos(a) * 20, Math.sin(a) * 20, 9, 1) * 2 - 1) +
      2 * (noise(x, z, 6, 2) * 2 - 1) -
      Math.hypot(x, z);
    d = Math.min(d, z + 59 + 1.5 * (noise(x, 0, 7, 3) * 2 - 1)); // the mountain's back is a cliff into the sea
    // the sea lies along the far side of the long slope and beyond its end
    const u = (x - M.x) * S.dx + (z - M.z) * S.dz,
      v = (x - M.x) * S.dz - (z - M.z) * S.dx; // + is the far side
    if (u > 0 && Math.hypot(u, v) > M.R[3] + 1.5) d = Math.min(d, S.w - v);
    if (u > S.r1 - 2) d = Math.min(d, Math.max(S.r1 - u, -v - 9));
    return d;
  };
  const isle = (o, x, z, k) =>
    o.r + 1.2 * (noise(x, z, 5, k) * 2 - 1) - Math.hypot(x - o.x, z - o.z);

  // stepping stones between two places, wherever the sea lies between them
  const stones = [];
  const bridge = (a, b) => {
    const L = Math.hypot(b.x - a.x, b.z - a.z),
      ux = (b.x - a.x) / L,
      uz = (b.z - a.z) / L,
      dry = (d) => {
        const x = a.x + ux * d,
          z = a.z + uz * d;
        return coast(x, z) > 0.4 || isle(east, x, z, 4) > 0.4 || isle(west, x, z, 5) > 0.4;
      };
    let s0 = 0;
    while (s0 < L && dry(s0)) s0 += 0.25;
    let s1 = s0;
    while (s1 < L && !dry(s1)) s1 += 0.25;
    const D = s1 - s0,
      R = 2.4,
      n = Math.max(0, Math.ceil((D - 2.6) / (2 * R + 2.6))),
      gap = (D - n * 2 * R) / (n + 1);
    for (let i = 0; i < n; i++) {
      const d = s0 + gap * (i + 1) + R * (2 * i + 1);
      stones.push({ x: a.x + ux * d, z: a.z + uz * d, r: R, h: BASE + 0.2 + (i % 2) * 0.5 });
    }
  };
  bridge(east, { x: 34, z: 14 });
  bridge(west, { x: west.x * 0.55, z: west.z * 0.55 });

  // ways up the mountain: a ramp to every level and, on the first three, a stair of blocks that only a jump climbs.
  // t runs from due south (0), towards the east when positive. [from, to] is the way it climbs
  const ways = [
    { k: 0, t: -0.72, way: 1 },
    { k: 1, t: 0.45, way: -1 },
    { k: 2, t: -0.72, way: 1 },
    { k: 3, t: 0.5, way: -1 },
    { k: 0, t: 0.12, way: 1, steps: true },
    { k: 1, t: -0.62, way: 1, steps: true },
    { k: 2, t: 0.22, way: 1, steps: true },
  ].map((w) => {
    const R = M.R[w.k],
      rm = R + 1.6,
      len = w.steps ? 9.6 : 12.5;
    return { ...w, R, t1: w.t + (w.way * len) / rm, land: 2.6 / rm };
  });

  const height = (x, z) => {
    let on = coast(x, z);
    const mx = x - M.x,
      mz = z - M.z,
      mr = Math.hypot(mx, mz),
      u = mx * S.dx + mz * S.dz,
      v = mx * S.dz - mz * S.dx,
      slope = Math.abs(v) < S.w && u > 6 && u < S.r1;
    // the plain: soft rises, and now and then a low shelf to hop onto
    const calm = Math.min(
      ss(34, 42, mr),
      ss(hill.r - 2, hill.r + 4, Math.hypot(x - hill.x, z - hill.z)),
      ss(mesa.r + 11, mesa.r + 14, Math.hypot(x - mesa.x, z - mesa.z)),
      ss(S.w + 2, S.w + 6, Math.abs(v)) + (u > S.r1 + 4 ? 1 : 0),
      ...[...hosts, start, gate].map((p) => ss(11, 15, Math.hypot(x - p.x, z - p.z))),
    );
    let h = BASE + 1.6 * noise(x, z, 17, 6) * calm;
    if (calm > 0.98) {
      const q = noise(x, z, 13, 7);
      if (q > 0.63) h = BASE + 0.8 + LEDGE;
      if (q > 0.8) h = BASE + 0.8 + LEDGE * 2;
    }
    const dh = Math.hypot(x - hill.x, z - hill.z);
    if (dh < hill.r) h += (hill.h * (1 + Math.cos((dh / hill.r) * Math.PI))) / 2;

    // the mesa: a ramp on the side of the start, blocks on the south side
    const ex = x - mesa.x,
      ez = z - mesa.z,
      er = Math.hypot(ex, ez);
    if (er < mesa.r) h = BASE + mesa.h;
    else if (Math.abs(ez) < 2.2 && ex < 0 && ex > -mesa.r - 11)
      h = Math.max(h, BASE + mesa.h * clamp((mesa.r + 10.5 + ex) / 10.5, 0, 1));
    else if (Math.abs(ex) < 2 && ez > 0 && er < mesa.r + 7.2)
      h = Math.max(h, BASE + LEDGE * (3 - Math.floor((er - mesa.r) / 2.4)));

    // the mountain, level by level
    if (mr < M.R[0] + 4) {
      let k = 0;
      while (k < 4 && mr < M.R[k]) k++;
      if (k) h = BASE + TIER * k;
      const t = Math.atan2(mx, mz);
      for (const w of ways) {
        if (k !== w.k || mr > w.R + 3.2) continue;
        const p = ((t - w.t) * w.way) / Math.abs(w.t1 - w.t);
        if (p < 0 || (t - w.t1) * w.way > w.land) continue;
        const from = BASE + TIER * w.k;
        h = w.steps
          ? from + Math.min(TIER, 1 + Math.floor(clamp(p, 0, 1) * 4))
          : Math.max(k ? 0 : h, from + TIER * clamp(p, 0, 1));
      }
    }
    if (slope) {
      h = Math.max(slopeH(u), u < M.R[3] ? h : 0);
      on = 9;
    }
    // out at sea
    if (on <= 0) {
      if (isle(east, x, z, 4) > 0) return BASE + 0.2 + 0.7 * noise(x, z, 8, 8);
      if (isle(west, x, z, 5) > 0)
        return BASE + 0.2 + (Math.hypot(x - west.x, z - west.z) < 4 ? LEDGE : 0);
      for (const s of stones) if (Math.hypot(x - s.x, z - s.z) < s.r) return s.h;
      return DEEP;
    }
    return h;
  };

  const h = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) h[j * N + i] = height((i - HALF) * flip, j - HALF);

  // a square is two triangles, split along whichever diagonal is nearer level, so that edges run clean instead of in teeth
  const cell = (x, z) => {
    const u = clamp(x + HALF, 0, N - 1.001),
      v = clamp(z + HALF, 0, N - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      k = j * N + i;
    return [u - i, v - j, h[k], h[k + 1], h[k + N], h[k + N + 1]];
  };
  const ground = (x, z) => {
      const [a, b, p, q, s, w] = cell(x, z);
      if (cut(p, q, s, w))
        return a + b < 1
          ? p + (q - p) * a + (s - p) * b
          : w + (s - w) * (1 - a) + (q - w) * (1 - b);
      return a > b ? p + (q - p) * a + (w - q) * b : p + (w - s) * a + (s - p) * b;
    },
    slope = (x, z, o) => {
      const [a, b, p, q, s, w] = cell(x, z);
      if (cut(p, q, s, w)) {
        if (a + b < 1) ((o.x = q - p), (o.z = s - p));
        else ((o.x = w - s), (o.z = w - q));
      } else if (a > b) ((o.x = q - p), (o.z = w - q));
      else ((o.x = w - s), (o.z = s - p));
      return Math.hypot(o.x, o.z);
    },
    land = (x, z) => ground(x, z) > BASE - 1;
  const at = (p, extra) => ({ x: p.x * flip, z: p.z, y: ground(p.x * flip, p.z), ...extra });
  return {
    seed,
    flip,
    h,
    ground,
    slope,
    land,
    start: at(start),
    gate: at(gate),
    hosts: hosts.map((p) => at(p)),
    summit: at(M),
    hill: at(hill),
    mesa: at(mesa),
    east: at(east),
    west: at(west),
    stones: stones.map((p) => at(p, { r: p.r })),
    slide: { from: at(out(S.r0 + 1)), to: at(out(S.r1 - 3)), dx: S.dx * flip, dz: S.dz },
  };
}

// every square a hero can reach from (x, z) by walking and jumping, as 1s in an N*N array. A jump covers `far` metres at most
export function reach(m, x, z, far = 5) {
  const seen = new Uint8Array(N * N),
    q = [],
    g = { x: 0, z: 0 },
    flat = new Uint8Array(N * N),
    id = (i, j) => j * N + i;
  for (let j = 1; j < N - 1; j++)
    for (let i = 1; i < N - 1; i++)
      flat[id(i, j)] = +(m.h[id(i, j)] > BASE - 1 && m.slope(i - HALF, j - HALF, g) < STEEP);
  const add = (k) => {
    if (seen[k]) return;
    seen[k] = 1;
    q.push(k);
  };
  add(id(Math.round(x) + HALF, Math.round(z) + HALF));
  while (q.length) {
    const k = q.pop(),
      i = k % N,
      j = (k / N) | 0,
      y = m.h[k];
    let edge = false;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = id(i + a, j + b);
      if (flat[n] && m.h[n] - y < STEEP) add(n);
      else edge = true;
    }
    if (!edge) continue;
    for (let b = -far; b <= far; b++)
      for (let a = -far; a <= far; a++) {
        const d = Math.hypot(a, b),
          ii = i + a,
          jj = j + b;
        if (d < 1 || d > far || ii < 1 || jj < 1 || ii >= N - 1 || jj >= N - 1) continue;
        const n = id(ii, jj);
        if (!flat[n] || seen[n] || m.h[n] - y > 1.2) continue;
        let ok = true;
        for (let s = 1; s < d && ok; s++)
          ok = m.h[id(Math.round(i + (a * s) / d), Math.round(j + (b * s) / d))] - y < 1.2;
        if (ok) add(n);
      }
  }
  return seen;
}

/** the first stage at or after `seed` where every place can be reached (nearly always the first one tried) */
export function pickMap(seed) {
  for (let s = seed; ; s++) {
    const m = makeMap(s),
      R = reach(m, m.start.x, m.start.z);
    if (places(m).every((p) => R[(Math.round(p.z) + HALF) * N + Math.round(p.x) + HALF])) return m;
  }
}
export const places = (m) => [
  m.summit,
  m.gate,
  m.hill,
  m.mesa,
  m.east,
  m.west,
  ...m.hosts,
  m.slide.from,
  m.slide.to,
];
