// Chambers built from 4 m blocks: Hades-style rooms with a little Dead Cells verticality (ledges up ramps, climbs of blocks
// only a jump reaches with a find on top, chasms to roll over).
// Pure data and seeded: the same seed always gives the same room. world.js turns a layout into floor, colliders, scenery and the nav mask.
// makeRoom({seed,enter,theme}) → a layout (fields at the end of makeRoom). enter: the outward direction [dx,dz] the hero should come in through.
import { Shape } from './shapes.js';
export const BS = 4;
const GW = 19,
  SPAN = 17, // the most blocks the floor may span along either axis, alcove included
  JH = 1, // the highest step a jump clears: player.js jumps at 7.6 m/s against 22 m/s² of gravity, about 1.3 m at the top
  D4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
export const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}; // mulberry32
export const mixSeed = (a, b) => {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x27d4eb2f);
  return (h ^ (h >>> 16)) >>> 0;
};
const rect = (w, h) => {
  const o = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o.push([x, y]);
  return o;
};
// regular templates the room's blocks are laid out in: rectangle, square, octagon (corners off), plus, L and T, all from clean rectangles
const TPL = {
  rect: (w, h) => rect(w, h),
  square: (w) => rect(w, w),
  oct: (w, h) =>
    rect(w, h).filter(([x, y]) => !((x === 0 || x === w - 1) && (y === 0 || y === h - 1))),
  plus: (w, h, r) => {
    const a = 3 + (r() < 0.5),
      b = 3 + (r() < 0.5);
    return rect(w, h).filter(([x, y]) => (y >= a && y < h - a) || (x >= b && x < w - b));
  },
  ell: (w, h, r) => {
    const ax = Math.ceil(w * (0.55 + r() * 0.1)),
      az = Math.ceil(h * (0.55 + r() * 0.1));
    return rect(w, h).filter(([x, y]) => x < ax || y < az);
  },
  tee: (w, h, r) => {
    const a = 4 + (r() < 0.5),
      b = 3 + (r() < 0.6);
    return rect(w, h).filter(([x, y]) => y < a || (x >= b && x < w - b));
  },
};
const TW = [
    ['rect', 2],
    ['square', 1],
    ['oct', 2],
    ['plus', 1.6],
    ['ell', 1.4],
    ['tee', 1.4],
  ],
  pickW = (r, L) => {
    let v = r() * L.reduce((s, e) => s + e[1], 0);
    for (const [k, w] of L) if ((v -= w) < 0) return k;
    return L[0][0];
  };
const rot = (p, n) => {
  for (let k = 0; k < n; k++) p = p.map(([x, y]) => [-y, x]);
  const mx = Math.min(...p.map((q) => q[0])),
    my = Math.min(...p.map((q) => q[1]));
  return p.map(([x, y]) => [x - mx, y - my]);
};
let lastSig = '';
export function makeRoom({ seed = 1, enter = [0, 1], theme = null } = {}) {
  for (let k = 0; k < 6; k++) {
    const R = attempt(seed + k * 7919, enter, theme);
    if (R && R.sig !== lastSig) {
      lastSig = R.sig;
      return R;
    }
  }
  const R = attempt(seed ^ 0x5bd1e995, enter, theme) || attempt(12345, enter, theme);
  lastSig = R.sig;
  return R;
}
function attempt(seed, enter, theme) {
  const r = rng(seed);
  for (let tries = 0; tries < 120; tries++) {
    const R = lay(r, enter, theme);
    if (R) {
      R.seed = seed;
      return R;
    }
  }
  return null;
}
function lay(r, enter, theme) {
  const N = GW * GW,
    T = new Uint8Array(N),
    at = (i, j) => (i >= 0 && j >= 0 && i < GW && j < GW ? T[i + j * GW] : 0),
    I = (k) => k % GW,
    J = (k) => (k / GW) | 0,
    nb = (k, d) => {
      const i = I(k) + d[0],
        j = J(k) + d[1];
      return i >= 0 && j >= 0 && i < GW && j < GW ? i + j * GW : -1;
    },
    T_ = (k) => (k < 0 ? 0 : T[k]);
  // 1. a regular template 12 to 15 blocks a side (48 to 60 m), turned and mirrored at random; the fighting core in its middle; a bay or an arm's end as an alcove
  const kind = pickW(r, TW),
    w = 12 + ((r() * 4) | 0),
    h = kind === 'square' ? w : 12 + ((r() * 4) | 0),
    turn = (r() * 4) | 0,
    flip = r() < 0.5;
  let cells = rot(
    TPL[kind](w, h, r).map(([x, y]) => [flip ? w - 1 - x : x, y]),
    turn,
  );
  const sw = Math.max(...cells.map((q) => q[0])) + 1,
    sh = Math.max(...cells.map((q) => q[1])) + 1,
    o0 = [(GW - sw) >> 1, (GW - sh) >> 1];
  for (const [x, y] of cells) T[o0[0] + x + (o0[1] + y) * GW] = 1;
  const cw = 4 + (r() < 0.3),
    ch = 4 + (r() < 0.3),
    c0 = [o0[0] + ((sw - cw) >> 1), o0[1] + ((sh - ch) >> 1)];
  for (const [x, y] of rect(cw, ch)) if (!T[c0[0] + x + (c0[1] + y) * GW]) return null;
  const alc = [],
    has = (x, y) => at(x, y) === 1;
  if (['rect', 'square', 'oct'].includes(kind) && r() < 0.75) {
    const d = D4[(r() * 4) | 0],
      len = d[0] ? sh : sw,
      room = SPAN - (d[0] ? sw : sh);
    if (room >= 1) {
      const bw = 3 + (r() < 0.5),
        bd = Math.min(2, room),
        off = ((len - bw) >> 1) + (((r() * 3) | 0) - 1),
        pts = [];
      for (let u = 0; u < bw; u++)
        for (let v = 0; v < bd; v++) {
          const x = d[0] ? (d[0] > 0 ? o0[0] + sw + v : o0[0] - 1 - v) : o0[0] + off + u,
            y = d[1] ? (d[1] > 0 ? o0[1] + sh + v : o0[1] - 1 - v) : o0[1] + off + u;
          pts.push([x, y]);
        }
      const back = pts.map(([x, y]) => [x - d[0] * bd, y - d[1] * bd]);
      for (const [x, y] of pts) T[x + y * GW] = 1;
      alc.push([...pts, ...back]);
    }
  } else if (kind !== 'rect' && kind !== 'square' && kind !== 'oct') {
    const ends = [];
    for (let k = 0; k < N; k++)
      if (T[k]) {
        const i = I(k),
          j = J(k);
        if ([0, 1, 2].every((a) => [0, 1, 2].every((b) => has(i + a, j + b)))) ends.push([i, j]);
      }
    const far = ends
      .sort(
        (p, q) => Math.hypot(q[0] - c0[0], q[1] - c0[1]) - Math.hypot(p[0] - c0[0], p[1] - c0[1]),
      )
      .slice(0, 4);
    if (far.length) {
      const [i, j] = far[(r() * far.length) | 0];
      alc.push(rect(3, 3).map(([a, b]) => [i + a, j + b]));
    }
  }
  const span = () => {
    let a = GW,
      b = -1,
      c = GW,
      d = -1;
    for (let k = 0; k < N; k++)
      if (T[k]) {
        a = Math.min(a, I(k));
        b = Math.max(b, I(k));
        c = Math.min(c, J(k));
        d = Math.max(d, J(k));
      }
    return [b - a + 1, d - c + 1];
  };
  // 2. one solid floor: no enclosed holes, no blocks that touch only at a corner
  const holes = () => {
    const seen = new Uint8Array(N),
      q = [];
    for (let k = 0; k < N; k++)
      if ((I(k) === 0 || J(k) === 0 || I(k) === GW - 1 || J(k) === GW - 1) && !T[k]) {
        seen[k] = 1;
        q.push(k);
      }
    while (q.length) {
      const k = q.pop();
      for (const d of D4) {
        const m = nb(k, d);
        if (m >= 0 && !seen[m] && !T[m]) {
          seen[m] = 1;
          q.push(m);
        }
      }
    }
    for (let k = 0; k < N; k++) if (!T[k] && !seen[k]) T[k] = 1;
  };
  for (let pass = 0, ch2 = 1; ch2 && pass < 20; pass++) {
    holes();
    ch2 = 0;
    for (let j = 0; j < GW - 1; j++)
      for (let i = 0; i < GW - 1; i++) {
        const a = at(i, j),
          b = at(i + 1, j),
          c = at(i, j + 1),
          d = at(i + 1, j + 1);
        if (a && d && !b && !c) {
          T[i + 1 + j * GW] = 1;
          ch2 = 1;
        } else if (b && c && !a && !d) {
          T[i + j * GW] = 1;
          ch2 = 1;
        }
      }
  }
  let n = T.reduce((s, v) => s + v, 0);
  const [sx, sz] = span();
  if (n < 105 || Math.max(sx, sz) > SPAN || Math.min(sx, sz) < 12) return null;
  // 3. doorways: three blocks in a row along one wall (a gate is wider than a block). The entry faces `enter`; exits go on the other walls
  const cand = [];
  for (let k = 0; k < N; k++)
    if (T[k])
      for (const d of D4) {
        const t = [-d[1], d[0]],
          a = nb(k, t),
          b = nb(k, [-t[0], -t[1]]);
        if (
          !T_(nb(k, d)) &&
          T_(a) &&
          T_(b) &&
          !T_(nb(a, d)) &&
          !T_(nb(b, d)) &&
          T_(nb(k, [-d[0], -d[1]]))
        )
          cand.push({ k, d });
      }
  const want0 =
      Math.abs(enter[0]) > Math.abs(enter[1])
        ? [Math.sign(enter[0]), 0]
        : [0, Math.sign(enter[1]) || 1],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1],
    mid = [c0[0] + cw / 2 - 0.5, c0[1] + ch / 2 - 0.5];
  const best = Math.max(...cand.map((c) => dot(c.d, want0)));
  if (!cand.length) return null;
  const ec = cand
    .filter((c) => dot(c.d, want0) === best)
    .sort(
      (a, b) =>
        Math.abs((I(a.k) - mid[0]) * a.d[1]) +
        Math.abs((J(a.k) - mid[1]) * a.d[0]) -
        Math.abs((I(b.k) - mid[0]) * b.d[1]) -
        Math.abs((J(b.k) - mid[1]) * b.d[0]) +
        (r() - 0.5) * 1.5,
    );
  const E = ec[0];
  const far = (a, b) => Math.abs(I(a) - I(b)) + Math.abs(J(a) - J(b)),
    ex = [];
  for (const c of cand
    .filter((c) => dot(c.d, E.d) < 1)
    .map((c) => ({ ...c, s: (dot(c.d, E.d) === -1 ? 2 : 1) + r() * 1.6 }))
    .sort((a, b) => b.s - a.s))
    if (ex.length < 3 && far(c.k, E.k) >= 4 && ex.every((o) => far(o.k, c.k) >= 3)) ex.push(c);
  if (!ex.length) for (const c of cand) if (!ex.length && c !== E && far(c.k, E.k) >= 5) ex.push(c);
  if (!ex.length) return null;
  // 4. what must stay flat and clear: the core, every doorway, and a flat walk from the entry through the core to every exit
  const K = new Uint8Array(N),
    CORE = new Uint8Array(N),
    ALC = new Uint8Array(N);
  for (const [x, y] of rect(cw, ch))
    CORE[c0[0] + x + (c0[1] + y) * GW] = K[c0[0] + x + (c0[1] + y) * GW] = 1;
  for (const c of [E, ...ex]) {
    const t = [-c.d[1], c.d[0]];
    for (const m of [c.k, nb(c.k, t), nb(c.k, [-t[0], -t[1]]), nb(c.k, [-c.d[0], -c.d[1]])])
      if (m >= 0) K[m] = 1;
  }
  const route = (a, b) => {
    const pr = new Int32Array(N).fill(-1),
      q = [a];
    pr[a] = a;
    while (q.length) {
      const k = q.shift();
      if (k === b) break;
      for (const d of D4) {
        const m = nb(k, d);
        if (m >= 0 && T[m] && pr[m] < 0) {
          pr[m] = k;
          q.push(m);
        }
      }
    }
    for (let k = b; k >= 0 && k !== a; k = pr[k]) K[k] = 1;
  };
  const cc = Math.round(mid[0]) + Math.round(mid[1]) * GW;
  route(E.k, cc);
  for (const c of ex) route(cc, c.k);
  for (const p of alc)
    for (const [x, y] of p) {
      const k = x + y * GW;
      if (T[k] && !K[k]) ALC[k] = 1;
    }
  // 5. features on the blocks that are left, each kept only if every block can still be walked to from the entry
  const free = (k) => k >= 0 && T[k] === 1 && !K[k] && !ALC[k],
    RD = {},
    H = new Float32Array(N),
    JMP = new Uint8Array(N), // ledge blocks of a climb: no ramp, reached only by jumping up from next door
    lvl = (k) => T[k] === 1 || T[k] === 8 || T[k] === 9;
  const reach = () => {
    const seen = new Uint8Array(N),
      q = [E.k];
    seen[E.k] = 1;
    let got = 1;
    while (q.length) {
      const k = q.pop();
      for (const d of D4) {
        const m = nb(k, d);
        if (m < 0 || seen[m] || !T[m]) continue;
        let ok = false;
        if (lvl(k) && lvl(m)) ok = true;
        else if (lvl(k) && T[m] === 4) ok = RD[m][0] === d[0] && RD[m][1] === d[1];
        else if (T[k] === 4 && T[m] === 3) ok = RD[k][0] === d[0] && RD[k][1] === d[1];
        else if (T[k] === 4 && lvl(m)) ok = RD[k][0] === -d[0] && RD[k][1] === -d[1];
        else if (T[k] === 3 && T[m] === 3) ok = H[k] === H[m];
        else if (T[k] === 3 && T[m] === 4) ok = RD[m][0] === -d[0] && RD[m][1] === -d[1];
        // a jump climbs onto a climb's block from floor or ledge less than JH below it. Dropping off one never counts
        // as a way to get anywhere, so a climb can't be the only route into some other part of the floor
        if (!ok && T[m] === 3 && JMP[m] && (lvl(k) || T[k] === 3)) {
          const up = H[m] - (T[k] === 3 ? H[k] : 0);
          ok = up > 0 && up <= JH;
        }
        if (ok) {
          seen[m] = 1;
          got++;
          q.push(m);
        }
      }
    }
    let all = 0;
    for (let k = 0; k < N; k++) if (lvl(k) || T[k] === 3 || T[k] === 4) all++;
    return got === all;
  };
  const tryPut = (cells, code, undo) => {
    const old = cells.map((k) => T[k]);
    cells.forEach((k) => (T[k] = code));
    if (reach()) return true;
    cells.forEach((k, i) => (T[k] = old[i]));
    undo?.();
    return false;
  };
  const near = (k, codes) =>
    [...D4, [1, 1], [-1, 1], [1, -1], [-1, -1]].some((d) => codes.includes(T_(nb(k, d))));
  const ledges = [],
    ramps = [],
    pits = [],
    obst = [],
    haz = [],
    anyFree = () => {
      const f = [];
      for (let k = 0; k < N; k++) if (free(k)) f.push(k);
      return f.length ? f[(r() * f.length) | 0] : 0;
    };
  // ledges up a ramp: one to four
  for (let g = 0, ng = 1 + (r() < 0.7) + (r() < 0.4) + (r() < 0.15); g < ng; g++)
    for (let t = 0; t < 90; t++) {
      const sz = [
          [2, 2],
          [2, 1],
          [1, 2],
          [3, 1],
          [1, 3],
          [3, 2],
          [2, 3],
          [2, 2],
        ][(r() * 8) | 0],
        k0 = anyFree(),
        i0 = I(k0) - ((r() * sz[0]) | 0),
        j0 = J(k0) - ((r() * sz[1]) | 0),
        cells = rect(...sz).map(([x, y]) => i0 + x + (j0 + y) * GW);
      if (
        !cells.every(free) ||
        (t < 45 && !cells.some((k) => D4.some((d) => !T_(nb(k, d))))) ||
        cells.some((k) => near(k, [3, 4]))
      )
        continue;
      const opts = [];
      for (const k of cells)
        for (const d of D4) {
          const q = nb(k, d);
          if (cells.includes(q) || !free(q)) continue;
          const low = nb(q, d);
          if (T_(low) !== 1) continue;
          opts.push([q, [-d[0], -d[1]]]);
        }
      if (!opts.length) continue;
      const [q, dir] = opts[(r() * opts.length) | 0],
        h = [1.2, 1.4, 1.6, 1.8, 2][(r() * 5) | 0];
      cells.forEach((k) => (H[k] = h));
      H[q] = h;
      RD[q] = dir;
      T[q] = 4;
      if (
        tryPut(cells, 3, () => {
          T[q] = 1;
          delete RD[q];
        })
      ) {
        ledges.push({ cells, h });
        ramps.push({ k: q, dir, h });
        break;
      }
      T[q] = 1;
      delete RD[q];
    }
  // climbs: one to three chains of one to three blocks with no ramp, each step 0.75 to 0.95 m above the one before, so only
  // a jump goes up. A climb starts from the floor (against the wall when it can) or from the top of a ramped ledge, for a
  // higher one; its top step carries a find (village.js puts a cache there). Foes don't follow: every step is a cliff to their nav
  const climbs = [],
    stepUp = () => 0.75 + r() * 0.2,
    wallSide = (k) => D4.some((d) => !T_(nb(k, d)));
  for (let c = 0, nc = 1 + (r() < 0.6) + (r() < 0.25); c < nc; c++)
    for (let t = 0; t < 70; t++) {
      const fromLedge = ledges.length > 0 && r() < 0.4,
        len = fromLedge ? 1 + (r() < 0.4) : 1 + (r() < 0.55) + (r() < 0.25);
      let k0, h0;
      if (fromLedge) {
        const L = ledges[(r() * ledges.length) | 0];
        k0 = nb(L.cells[(r() * L.cells.length) | 0], D4[(r() * 4) | 0]);
        h0 = L.h + stepUp();
      } else {
        k0 = anyFree();
        if (t < 50 && !wallSide(k0)) continue;
        h0 = stepUp();
      }
      if (!free(k0)) continue;
      const cells = [k0],
        hs = [h0];
      for (let s = 1; s < len; s++) {
        const opt = D4.map((d) => nb(cells[s - 1], d)).filter((q) => free(q) && !cells.includes(q)),
          h = hs[s - 1] + stepUp();
        if (!opt.length || h > 3.4) break;
        cells.push(opt[(r() * opt.length) | 0]);
        hs.push(h);
      }
      if (cells.some((k) => near(k, [2, 4]))) continue;
      cells.forEach((k, i) => {
        H[k] = hs[i];
        JMP[k] = 1;
      });
      if (tryPut(cells, 3, () => cells.forEach((k) => (JMP[k] = 0)))) {
        climbs.push({ cells, hs });
        break;
      }
    }
  for (let p = 0, np = r() < 0.8 ? 1 + (r() < 0.5) + (r() < 0.2) : 0; p < np; p++)
    for (let t = 0; t < 40; t++) {
      const k = anyFree();
      if (!free(k) || near(k, [2, 3, 4])) continue;
      const d = D4[(r() * 4) | 0],
        two = r() < 0.5 && free(nb(k, d)) && !near(nb(k, d), [2, 3, 4]),
        cells = two ? [k, nb(k, d)] : [k];
      if (!tryPut(cells, 2)) continue;
      const ax = two ? d : r() < 0.5 ? [1, 0] : [0, 1],
        cx = cells.reduce((s, m) => s + I(m), 0) / cells.length,
        cz = cells.reduce((s, m) => s + J(m), 0) / cells.length,
        L = (cells.length * BS) / 2 - 0.8;
      pits.push({
        i: cx,
        j: cz,
        hl: Math.abs(ax[0]) ? L : 1.2,
        hd: Math.abs(ax[0]) ? 1.2 : L,
        cells,
      });
      break;
    }
  const no = 4 + ((r() * 5) | 0);
  for (let o = 0, t = 0; o < no && t < 80; t++) {
    const k = anyFree();
    if (!free(k) || near(k, [5, 6, 7, 2, 4])) continue;
    const ty = pickW(r, [
      [5, 1.4],
      [6, 1],
      [7, 1.2],
    ]);
    if (tryPut([k], ty)) {
      obst.push({ k, type: ty, ax: r() < 0.5 ? 0 : 1 });
      o++;
    }
  }
  if (theme && r() < 0.7) {
    const code = theme === 'bog' ? 9 : 8;
    for (let t = 0; t < 40 && !haz.length; t++) {
      const k = 1 + ((r() * (N - 2)) | 0),
        d = D4[(r() * 4) | 0],
        m = nb(k, d),
        cells = r() < 0.55 && free(m) ? [k, m] : [k];
      if (!cells.every(free) || cells.some((c) => near(c, [2, 3, 4]))) continue;
      cells.forEach((c) => (T[c] = code));
      haz.push(...cells);
    }
  }
  // 6. breakables (one up on each ledge, as a reason to climb), spawn blocks along the walls, alcoves for hamlets and visitors
  const ox = c0[0] + cw / 2,
    oy = c0[1] + ch / 2,
    X = (i) => (i + 0.5 - ox) * BS,
    Z = (j) => (j + 0.5 - oy) * BS,
    jars = [];
  for (let q = 0, want2 = 5 + ((r() * 4) | 0), t = 0; q < want2 && t < 60; t++) {
    const k = (r() * N) | 0;
    if (T[k] !== 1 || K[k] || CORE[k]) continue;
    jars.push({ x: X(I(k)) + (r() - 0.5) * 2.2, z: Z(J(k)) + (r() - 0.5) * 2.2, y: 0 });
    q++;
  }
  for (const L of ledges) {
    const k = L.cells[(r() * L.cells.length) | 0];
    jars.push({ x: X(I(k)) + (r() - 0.5) * 1.6, z: Z(J(k)) + (r() - 0.5) * 1.6, y: L.h });
  }
  const doorOf = (c) => {
    const k = c.k;
    return {
      k,
      x: X(I(k)),
      z: Z(J(k)),
      nx: c.d[0],
      nz: c.d[1],
      yaw: Math.atan2(-c.d[0], -c.d[1]),
      ex: X(I(k)) + (c.d[0] * BS) / 2,
      ez: Z(J(k)) + (c.d[1] * BS) / 2,
    };
  };
  const spawns = [];
  for (let k = 0; k < N; k++)
    if (T[k] === 1 && D4.some((d) => !T_(nb(k, d))) && far(k, E.k) >= 3)
      spawns.push({ x: X(I(k)), z: Z(J(k)), door: ex.some((c) => c.k === k) });
  const alcoves = alc
    .map((p) => {
      const ks = p.map(([x, y]) => x + y * GW).filter((k) => T[k] === 1 && ALC[k]);
      if (ks.length < 4) return null;
      const xs = ks.map(I),
        ys = ks.map(J),
        w = Math.max(...xs) - Math.min(...xs) + 1,
        h = Math.max(...ys) - Math.min(...ys) + 1;
      return {
        x: X((Math.max(...xs) + Math.min(...xs)) / 2),
        z: Z((Math.max(...ys) + Math.min(...ys)) / 2),
        r: (Math.min(w, h) * BS) / 2,
        n: ks.length,
      };
    })
    .filter(Boolean);
  // the outline: the edges of the floor blocks chained into one polygon, then straight runs merged
  const nx = {};
  for (let k = 0; k < N; k++)
    if (T[k]) {
      const i = I(k),
        j = J(k),
        e = (a, b, c2, d) => (nx[a + ',' + b] = [c2, d]);
      if (!at(i, j - 1)) e(i, j, i + 1, j);
      if (!at(i + 1, j)) e(i + 1, j, i + 1, j + 1);
      if (!at(i, j + 1)) e(i + 1, j + 1, i, j + 1);
      if (!at(i - 1, j)) e(i, j + 1, i, j);
    }
  const s0 = Object.keys(nx)[0],
    poly = [];
  let cur = s0.split(',').map(Number);
  for (let g = 0; g < 4000; g++) {
    poly.push(cur);
    const q = nx[cur[0] + ',' + cur[1]];
    if (!q) return null;
    cur = q;
    if (cur[0] + ',' + cur[1] === s0) break;
  }
  const simp = poly
    .filter((p, i) => {
      const a = poly[(i + poly.length - 1) % poly.length],
        b = poly[(i + 1) % poly.length];
      return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
    })
    .map(([i, j]) => [(i - ox) * BS, (j - oy) * BS]);
  const shape = new Shape(simp, { kind: 'blocks' });
  const sig = [...T].join('') + ledges.map((l) => l.h).join() + pits.length;
  return {
    T,
    H,
    RD,
    K,
    CORE,
    ALC,
    GW,
    BS,
    ox,
    oy,
    n,
    shape,
    sig,
    theme,
    core: { x: 0, z: 0, r: (Math.min(cw, ch) * BS) / 2 },
    entry: doorOf(E),
    doors: ex.map(doorOf),
    // every raised block to build: the ramped ledges, then each step of a climb as a ledge of its own height
    ledges: [
      ...ledges,
      ...climbs.flatMap((c) => c.cells.map((k, i) => ({ cells: [k], h: c.hs[i] }))),
    ].map((l) => ({
      h: l.h,
      cells: l.cells.map((k) => ({ k, x: X(I(k)), z: Z(J(k)) })),
    })),
    // the top of each climb, where a find waits: its centre and height
    perches: climbs.map((c) => {
      const k = c.cells[c.cells.length - 1];
      return { x: X(I(k)), z: Z(J(k)), y: c.hs[c.hs.length - 1] };
    }),
    ramps: ramps.map((q) => ({
      k: q.k,
      x: X(I(q.k)),
      z: Z(J(q.k)),
      dx: q.dir[0],
      dz: q.dir[1],
      h: q.h,
    })),
    pits: pits.map((p) => ({ x: X(p.i), z: Z(p.j), hw: p.hl, hd: p.hd })),
    obst: obst.map((o) => ({ type: o.type, ax: o.ax, x: X(I(o.k)), z: Z(J(o.k)) })),
    hazards: haz.map((k) => ({ x: X(I(k)), z: Z(J(k)), type: T[k] === 9 ? 'bog' : 'spike' })),
    jars,
    spawns,
    alcoves,
    cell(x, z) {
      const i = Math.floor(x / BS + ox),
        j = Math.floor(z / BS + oy);
      return i >= 0 && j >= 0 && i < GW && j < GW ? i + j * GW : -1;
    },
    code(x, z) {
      const k = this.cell(x, z);
      return k < 0 ? 0 : T[k];
    },
    // height of the ground under a point: a ledge's top, partway up a ramp, or the floor
    ground(x, z) {
      const k = this.cell(x, z);
      if (k < 0) return 0;
      if (T[k] === 3) return H[k];
      if (T[k] === 4) {
        const d = RD[k],
          cx = X(I(k)),
          cz = Z(J(k)),
          u = (x - cx) * d[0] + (z - cz) * d[1];
        return Math.max(0, Math.min(1, (u + BS / 2) / BS)) * H[k];
      }
      return 0;
    },
    // the same, but a ramp is the five steps it is drawn as (stageDressing.js): where a foot stands on it
    step(x, z) {
      const k = this.cell(x, z);
      if (k < 0 || T[k] !== 4) return this.ground(x, z);
      const d = RD[k],
        u = (x - X(I(k))) * d[0] + (z - Z(J(k))) * d[1],
        n = Math.max(0, Math.min(4, Math.floor(((u + BS / 2) / BS) * 5)));
      return (H[k] * (n + 0.5)) / 5;
    },
    pit(x, z, m = 0) {
      for (const p of this.pits)
        if (Math.abs(x - p.x) < p.hw + m && Math.abs(z - p.z) < p.hd + m) return p;
      return null;
    },
    haz(x, z) {
      const c = this.code(x, z);
      return c === 8 ? 'spike' : c === 9 ? 'bog' : null;
    },
  };
}
