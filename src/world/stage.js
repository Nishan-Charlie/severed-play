// The current chamber and everything that changes when a new one starts: the seed and region, its block layout (ROOM), the bounded
// floor (bound) with its wall and scenery edge, the boss arena flags, the lanterns, and newWorld / makeArena, which set all of it.
import RAPIER from 'rapier';
import { THREE, scene, V, TAU, rnd, pickOne, inkWorld as ink, inked } from '../core/core.js';
import { puff } from '../effects/fx.js';
import { G, P as PL } from '../core/state.js';
import { arenaShape } from './shapes.js';
import { makeRoom } from './rooms.js';
import { buildArena, arenaKind } from './arenas.js';
import { biomeIndex, hash } from './terrainNoise.js';
import {
  world,
  SG,
  ringB,
  home,
  PLAZA,
  resetHooks,
  SIZE,
  solidDisc,
  dropSolid,
} from './worldPhysics.js';
import { WILD } from './arenas/index.js';
import { icePatch, clearIce, iceOn } from './ice.js';
import { shatter } from './debris.js';
import { reflow, open, steps, mask, centreNav, N, oz, ox, cz_, cx_, raster } from './nav.js';
import {
  ringM,
  rimGeo,
  raw,
  CA,
  stoneC,
  CO,
  batch,
  baked,
  paint,
  blockG,
  mB,
  rockG,
  mR,
  leafG,
  mL,
  inkLeaf,
  trunkG,
  mT,
} from './sceneryKit.js';
import {
  NEUTRAL,
  EB,
  areaName,
  pickArea,
  AREAS,
  retint,
  REGIONS,
  setPlace,
  place_,
} from './regions.js';
import { dressRoom } from './stageDressing.js';
import { chunks, drop, FAM, PLAIN, forced, stream, key } from './chunks.js';
import { SPK, lamps, apply, mixT } from './daylight.js';

let wallC = [],
  bound = null,
  edgeG = null;
function wallsFor(s) {
  for (const c of wallC) world.removeCollider(c, false);
  wallC = [];
  if (!s) return;
  for (const e of s.E) {
    const y = Math.atan2(-e.dz, e.dx);
    wallC.push(
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(e.l / 2 + 0.35, 5, 0.6)
          .setTranslation(e.x0 + e.dx / 2 + e.nx * 0.6, 5, e.z0 + e.dz / 2 + e.nz * 0.6)
          .setRotation({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) })
          .setCollisionGroups(SG),
        ringB,
      ),
    );
  }
}
export const bounds = () => bound;
// the block layout of the current chamber (rooms.js), or null in boss arenas, the hub and the title map
let ROOM = null,
  RUD = false,
  lastSp = [];
export const room = () => ROOM,
  spikeState = () => SPK; // SPK: spikes 0 down, 1 rattling (about to rise), 2 up
// G.stage: an open stage (src/stage/), which answers for the ground in place of a room
export const stepAt = (x, z) => (G.stage ? G.stage.ground(x, z) : ROOM ? ROOM.step(x, z) : 0); // ramps as the steps they are drawn as, for feet
export const groundAt = (x, z) => (G.stage ? G.stage.ground(x, z) : ROOM ? ROOM.ground(x, z) : 0),
  pitAt = (x, z, m = 0) => (G.stage ? !G.stage.land(x, z) : !!ROOM?.pit(x, z, m)),
  hazAt = (x, z) => (ROOM ? ROOM.haz(x, z) : ARS?.mud?.(x, z) ? 'bog' : null),
  iceAt = (x, z) => !!ARS?.ice?.(x, z) || icePatch(x, z); // underfoot, where feet slide
export const flat = (x, z) => !ROOM || (ROOM.code(x, z) === 1 && !ROOM.pit(x, z, 1)); // plain floor at ground level: no ledge, ramp, chasm, hazard or obstacle block
// a spawn block along the walls of the chamber, at least min from `from`, reachable, and not one of the last two used
export function roomSpawn(from, min = 11) {
  if (!ROOM) return null;
  reflow(from.x, from.z);
  const L = ROOM.spawns
    .map((s, i) => ({ ...s, i }))
    .filter(
      (s) =>
        !lastSp.includes(s.i) &&
        Math.hypot(s.x - from.x, s.z - from.z) >= min &&
        open(s.x, s.z) &&
        steps(s.x, s.z) < 9000,
    );
  if (!L.length) return null;
  const s = L[(Math.random() * L.length) | 0];
  lastSp = [s.i, lastSp[0]];
  return { x: s.x + rnd(-0.8, 0.8), z: s.z + rnd(-0.8, 0.8) };
}
export let gen = 0; // extras: round obstacles added by villages and gates; marks: minimap markers {x,z,c}; resetHooks run when a new map is built
let ARK = '',
  ARS = null,
  HI = 0,
  HJ = 0;
const killArena = () => {
  for (const s of ARS?.up || []) dropSolid(s.e);
  ARS?.dispose();
  clearIce();
  ARS = null;
}; // ARK: which boss arena the plaza is dressed as ('' = the generic plaza); ARS: its set dressing
// the boss arena standing now, with what in it can be run into (up) and its loose pieces
export const arenaNow = () => ARS;
/** a loose piece goes to bits: the cart Zhu Bajie ran into */
export function dropLoose(s) {
  const i = ARS?.up.indexOf(s) ?? -1;
  if (i < 0) return;
  ARS.up.splice(i, 1);
  dropSolid(s.e);
  raster();
  const m = ARS.loose[s.id];
  if (m) m.visible = false;
  shatter(s.x, 0.4, s.z, '#7c5d40', 18, 0.7, null, 6, 1.4);
}
export function arena(on) {
  ringM.visible = on && !!bound && !WILD[ARK]; // a natural arena is held in by its own banks, not a ring of light
  if (!on) {
    killArena();
    ARK = '';
    setBound(null);
  }
}

/* ── deterministic noise: the same seed always grows the same world ── */
let SEED = 1; // an area of the run keeps the whole map in one region; -1 (the title screen) lets regions blend across the map
let REGION = -1;
let AR = NEUTRAL,
  AI = -1,
  lastReg = -1,
  lastArea = -1;
/* ── a bounded floor: the shape, a wall of scenery just beyond its edge, and a dark band so the edge reads ──
   The edge is cut into runs of one kind each (trees, cliffs, ruined walls, fences, bog water), chosen from the area; a backing of tall trees stands behind every run so the camera never sees an empty distance.
   Everything is instanced (one draw per kind) on the materials the map already uses. The real stop is a collider along every edge (wallsFor) and the nav mask. */
const HAZ = {
  'Mire of Lanterns': 'bog',
  'Salt Flats': 'bog',
  'Red Orchard': 'bog',
  'Ossuary Steps': 'spike',
  'Burnt Chapel': 'spike',
  'Standing Stones': 'spike',
  'Ember Fields': 'spike',
  'Frost Hollow': 'spike',
}; // which hazard an area's chambers may hold
const EDGE = {
  'Mire of Lanterns': { bog: 3, trees: 2, fence: 1 },
  'Standing Stones': { cliff: 3, trees: 1, wall: 1 },
  'Gallows Wood': { trees: 4, fence: 1, cliff: 1 },
  'Ember Fields': { fence: 2, trees: 2, cliff: 1, wall: 1 },
  'Burnt Chapel': { wall: 4, trees: 1, cliff: 1 },
  'Red Orchard': { fence: 3, trees: 3, wall: 1 },
  'Ossuary Steps': { wall: 3, cliff: 3 },
  'Frost Hollow': { cliff: 3, trees: 3 },
  'Salt Flats': { cliff: 3, wall: 1, bog: 2 },
};
function killEdge() {
  if (!edgeG) return;
  edgeG.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.userData.own) o.geometry.dispose();
  });
  edgeG.removeFromParent();
  edgeG = null;
}
function setBound(s) {
  if (!s || s !== ROOM?.shape) {
    if (chunks.has('room')) drop('room');
    ROOM = null;
  }
  bound = s;
  wallsFor(s);
  killEdge();
  ringM.visible = false;
  mask.fill(0);
  if (!s) {
    placeLamps();
    return;
  }
  centreNav(home.x, home.z);
  mask.fill(3);
  for (let j = 0; j < N; j++) {
    const z = (j + 0.5) / 2 + oz;
    if (z < s.z0 - 1 || z > s.z1 + 1) continue;
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / 2 + ox;
      if (x < s.x0 - 1 || x > s.x1 + 1) continue;
      const d = s.depth(x, z);
      mask[j * N + i] = (d < 0.42 ? 1 : 0) | (d < 0 ? 2 : 0);
    }
  }
  if (ROOM)
    for (const [x0, x1, z0, z1] of [
      ...ROOM.pits.map((p) => [p.x - p.hw, p.x + p.hw, p.z - p.hd, p.z + p.hd]),
      ...cliffs(ROOM),
    ])
      for (let j = Math.max(0, cz_(z0 - 0.42)); j <= Math.min(N - 1, cz_(z1 + 0.42)); j++)
        for (let i = Math.max(0, cx_(x0 - 0.42)); i <= Math.min(N - 1, cx_(x1 + 0.42)); i++)
          mask[j * N + i] |= 1; // chasms and ledge sides: closed to walking, open to sight
  if (s.arena) {
    ringM.geometry.dispose();
    ringM.geometry = rimGeo(s);
    ringM.visible = !WILD[s.kind];
  }
  buildEdge(s);
  placeLamps();
}
function buildEdge(s) {
  const g = (edgeG = new THREE.Group()),
    c = { g },
    bi = biomeIndex(s.ox || 0, s.oz || 0),
    X = WILD[s.kind], // a natural arena may say what grows behind it
    B = X?.leaf ? { ...EB[bi], leaf: X.leaf } : EB[bi],
    W = X?.edge || EDGE[areaName()] || { trees: 3, cliff: 2 },
    it = {},
    lv = [],
    tk = [],
    blk = [],
    rk = [],
    wv = [],
    wc = [];
  scene.add(g);
  const DR = ROOM && s === ROOM.shape ? [ROOM.entry, ...ROOM.doors] : [],
    gap = (x, z) =>
      DR.some((d) => {
        const u = (x - d.ex) * d.nx + (z - d.ez) * d.nz,
          l = Math.abs((x - d.ex) * d.nz - (z - d.ez) * d.nx);
        return u > -1 && u < 11 && l < 3.3 + u * 0.3;
      }); // a chamber's doorways stay open in the scenery, so the way in and the ways on read from afar
  const pickW = (o) => {
      const e = Object.entries(o);
      let v = Math.random() * e.reduce((a, b) => a + b[1], 0);
      for (const [k, w] of e) if ((v -= w) < 0) return k;
      return e[0][0];
    },
    has = (n) => raw && raw[n],
    ok = (x, z) => s.depth(x, z) < (RUD && DR.length ? -2.6 : -0.7) && !gap(x, z);
  const col = (l) => {
      CA.set(pickOne(l)).offsetHSL(rnd(-0.025, 0.025), rnd(-0.08, 0.04), rnd(-0.12, 0.12));
      return '#' + CA.getHexString();
    },
    stn = () => {
      CA.set(pickOne(stoneC)).offsetHSL(0, 0, rnd(-0.06, 0.06));
      return '#' + CA.getHexString();
    };
  const P_ = (q, d, l = 0) => ({ x: q.x + q.nx * d + q.tx * l, z: q.z + q.nz * d + q.tz * l }),
    yawOf = (q) => Math.atan2(-q.tz, q.tx);
  const low = (x, z) => (s.edge(x, z).e.nz > 0.3 && !s.arena ? 0.4 : 1),
    put = (n, x, z, o = {}) => {
      if (!has(n) || !ok(x, z)) return false;
      const sc = (o.s ?? 1) * low(x, z);
      (it[n] || (it[n] = [])).push([
        x,
        o.y ?? 0,
        z,
        sc * rnd(0.85, 1.2),
        sc * (o.h ?? 1) * rnd(0.85, 1.35),
        sc * rnd(0.85, 1.2),
        rnd(-0.1, 0.1),
        o.yaw ?? rnd(TAU),
        rnd(-0.1, 0.1),
        o.col ?? '#ffffff',
      ]);
      return true;
    };
  const fw = Object.fromEntries(
    Object.entries(FAM).map(([k, v]) => [
      k,
      Math.max(0.01, v[1][bi] * ((X?.tf || AR.tf)?.[k] ?? 1)),
    ]),
  );
  const tree = (x, z, sc) => {
    if (!ok(x, z)) return;
    sc *= low(x, z);
    const fam = raw?.oakA ? pickW(fw) : 'blob';
    if (fam !== 'blob') {
      const k = pickOne(FAM[fam][0]);
      if (
        put(k, x, z, {
          s: sc * (fam === 'fir' ? 0.95 : 1),
          col: PLAIN.has(k) ? '#ffffff' : col(B.leaf),
        })
      )
        return;
    }
    tk.push([x, 1.5 * sc, z, 0.38 * sc, 3 * sc, 0.38 * sc, 0, 0, 0, '#6d4630']);
    lv.push(
      [x, 3.3 * sc, z, 1.8 * sc, 1.4 * sc, 1.8 * sc, 0, rnd(3), 0, col(B.leaf)],
      [x + 0.7 * sc, 2.6 * sc, z + 0.4 * sc, 1.2 * sc, 1 * sc, 1.2 * sc, 0, rnd(3), 0, col(B.leaf)],
    );
  };
  const along = (t0, t1, st, f) => {
      for (let t = t0 + rnd(st); t < t1; t += st * rnd(0.75, 1.25)) f(s.at(t), t);
    },
    rows = (t0, t1, R) => {
      for (const [d, st, k] of R)
        along(t0, t1, st, (q) => {
          const p = P_(q, d + rnd(-0.6, 0.6), rnd(-0.6, 0.6));
          tree(p.x, p.z, k * rnd(0.85, 1.2));
        });
    };
  const S = {
    trees: (t0, t1) =>
      rows(t0, t1, [
        [1.5, 2, 1.15],
        [3.4, 2.3, 1.35],
        [5.6, 2.8, 1.55],
        [8, 3.4, 1.8],
      ]),
    cliff: (t0, t1) => {
      const nm = [
        'rockMesa',
        'rockStack',
        'spire',
        'rockA',
        'rockE',
        'rockH',
        'rockM',
        'rockP',
      ].filter(has);
      for (const [d, st, k] of [
        [1.5, 2.4, 2.4],
        [3.8, 3, 3.1],
      ])
        along(t0, t1, st, (q) => {
          const p = P_(q, d + rnd(-0.5, 0.5), rnd(-0.8, 0.8)),
            sc = k * rnd(0.8, 1.3);
          if (!ok(p.x, p.z)) return;
          if (nm.length) {
            const n = pickOne(nm);
            put(n, p.x, p.z, {
              s: sc,
              h: rnd(1.3, 2.2),
              col: n === 'spire' ? '#ffffff' : stn(),
              y: -0.25,
            });
          } else
            rk.push([
              p.x,
              sc * 0.8,
              p.z,
              sc * rnd(1, 1.4),
              sc * rnd(1.2, 1.9),
              sc * rnd(1, 1.4),
              rnd(-0.3, 0.3),
              rnd(TAU),
              rnd(-0.3, 0.3),
              stn(),
            ]);
        });
      rows(t0, t1, [[6.5, 3.4, 1.7]]);
    },
    wall: (t0, t1) => {
      for (let t = t0; t < t1; t += 1.3) {
        const q = s.at(t + 0.65),
          p = P_(q, 0.95),
          n = Math.floor(
            rnd(2, 6) * low(q.x + q.nx, q.z + q.nz) + (low(q.x + q.nx, q.z + q.nz) < 1 ? 1 : 0),
          ),
          y = yawOf(q);
        if (!ok(p.x, p.z)) continue;
        for (let k = 0; k < n; k++) {
          CA.set(pickOne(stoneC));
          if (k >= n - 2 && Math.random() < 0.25) CA.lerp(CO.set(B.leaf[1]), 0.3);
          blk.push([
            p.x,
            0.28 + k * 0.55,
            p.z,
            1.32,
            0.55,
            1.15,
            0,
            y + rnd(-0.04, 0.04),
            0,
            '#' + CA.getHexString(),
          ]);
        }
        if (Math.random() < 0.1) put('brokenCol', p.x, p.z, { s: 1.1, y: 0 });
      }
      rows(t0, t1, [
        [3.4, 2.6, 1.3],
        [6, 3.2, 1.6],
      ]);
    },
    fence: (t0, t1) => {
      along(t0, t1, 1.7, (q) => {
        const p = P_(q, 0.9);
        if (has('fence') && ok(p.x, p.z))
          (it.fence || (it.fence = [])).push([
            p.x,
            0,
            p.z,
            1.1,
            1.1,
            1.1,
            0,
            yawOf(q),
            0,
            '#ffffff',
          ]);
      });
      const nm = ['bushRound', 'bushLump', 'bushSpike', 'bushFlat', 'berry'].filter(has);
      if (nm.length)
        along(t0, t1, 2.1, (q) => {
          const p = P_(q, 2.2 + rnd(1), rnd(-0.8, 0.8));
          put(pickOne(nm), p.x, p.z, { s: rnd(1.2, 1.8), col: col(B.leaf) });
        });
      rows(t0, t1, [
        [4.8, 2.8, 1.4],
        [7.4, 3.4, 1.7],
      ]);
    },
    bog: (t0, t1) => {
      const pts = [];
      for (let t = t0; t <= t1; t += 1.2) pts.push(s.at(t));
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i],
          b = pts[i + 1];
        for (const [d0, d1, y, c2] of [
          [0.1, 3.9, 0.05, '#1c3a3e'],
          [1.5, 3.1, 0.065, '#2c5658'],
        ]) {
          const q = [
            [a, d0],
            [a, d1],
            [b, d1],
            [b, d0],
          ].map(([e, d]) => [e.x + e.nx * d, e.z + e.nz * d]);
          if (q.some((p) => !ok(p[0], p[1]) && s.depth(p[0], p[1]) > -0.1)) continue;
          for (const p of q) {
            wv.push(p[0], y, p[1]);
            CO.set(c2);
            wc.push(CO.r, CO.g, CO.b);
          }
        }
      }
      const nm = ['tall', 'sprig', 'fern'].filter(has);
      if (nm.length)
        along(t0, t1, 0.9, (q) => {
          const p = P_(q, rnd(0.3, 1.6), rnd(-0.5, 0.5));
          put(pickOne(nm), p.x, p.z, { s: rnd(1.1, 1.7), col: col(B.grass) });
        });
      along(t0, t1, 5, (q) => {
        const p = P_(q, rnd(2, 3.4));
        if (ok(p.x, p.z) && has('rockM'))
          put('rockM', p.x, p.z, { s: rnd(0.8, 1.3), h: 0.5, col: stn(), y: -0.1 });
      });
      rows(t0, t1, [
        [5.2, 2.6, 1.4],
        [8, 3.2, 1.7],
      ]);
    },
  };
  if (!s.arena) {
    const dom = pickW(W),
      sec = pickW(W),
      end = rnd(s.per) + s.per;
    for (let t = end - s.per; t < end;) {
      const len = Math.min(end - t, rnd(11, 22));
      S[Math.random() < 0.62 ? dom : Math.random() < 0.5 ? sec : pickW(W)](t, t + len);
      t += len;
    }
  }
  rows(
    0,
    s.per,
    s.arena
      ? [
          [9.5, 3.2, 1.7],
          [12.8, 3.6, 2],
          [16, 4, 2.2],
        ]
      : [
          [11, 3.4, 1.9],
          [14.5, 3.8, 2.1],
          [18, 4.4, 2.3],
        ],
  );
  for (const n in it) batch(c, baked(n), paint, it[n]);
  if (blk.length) batch(c, blockG, mB, blk);
  if (rk.length) batch(c, rockG, mR, rk);
  if (lv.length) batch(c, leafG, mL, lv, inkLeaf);
  if (tk.length) batch(c, trunkG, mT, tk);
  if (wv.length) {
    const geo = new THREE.BufferGeometry(),
      n = wv.length / 12,
      ix = [];
    for (let i = 0; i < n; i++) {
      const a = i * 4;
      ix.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
    geo.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        new Float32Array(wv.length).map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    geo.setIndex(ix);
    const m = new THREE.Mesh(geo, paint);
    m.userData.own = 1;
    m.receiveShadow = true;
    g.add(m);
  }
}
// a dark skirt outside the floor and a darker band just inside the edge, painted onto each ground square
function shade(g, X, Z) {
  const s = bound,
    px = (x) => (x - X + 16) * 16,
    pz = (z) => (z - Z + 16) * 16;
  g.save();
  g.globalAlpha = 1;
  s.trace(g, px, pz);
  g.rect(-80, -80, 672, 672);
  g.fillStyle = 'rgba(12,16,10,.55)';
  g.fill('evenodd');
  s.trace(g, px, pz);
  g.clip();
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(18,14,10,.16)';
  g.lineWidth = 2 * (ROOM ? 2.2 : 4.6) * 16;
  g.stroke();
  g.strokeStyle = 'rgba(18,14,10,.3)';
  g.lineWidth = 2 * (ROOM ? 0.8 : 1.9) * 16;
  g.stroke();
  g.restore();
  if (ROOM) roomArt(g, X, Z);
}
// a chamber's blocks painted on the ground: faint seams between floor blocks, spike grates, bog water, and the chasms cut clean through
function roomArt(g, X, Z) {
  const R = ROOM,
    B = R.BS,
    px = (x) => (x - X + 16) * 16,
    pz = (z) => (z - Z + 16) * 16,
    G = R.GW;
  g.save();
  for (let k = 0; k < G * G; k++) {
    const t = R.T[k];
    if (!t) continue;
    const x = ((k % G) - R.ox) * B,
      z = (((k / G) | 0) - R.oy) * B;
    if (x > X + 16 || x + B < X - 16 || z > Z + 16 || z + B < Z - 16) continue;
    const u = px(x),
      v = pz(z),
      w = B * 16;
    if (t === 1 || (t >= 5 && t <= 7)) {
      g.globalAlpha = ((k % G) + ((k / G) | 0)) % 2 ? 0.05 : 0;
      g.fillStyle = '#fff3cf';
      g.fillRect(u, v, w, w);
      g.globalAlpha = 0.16;
      g.strokeStyle = '#2a2118';
      g.lineWidth = 2;
      g.strokeRect(u + 1, v + 1, w - 2, w - 2);
    }
    if (t === 8) {
      g.globalAlpha = 0.92;
      g.fillStyle = '#3a3431';
      g.fillRect(u + 3, v + 3, w - 6, w - 6);
      g.fillStyle = '#17120f';
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++) {
          g.beginPath();
          g.arc(u + ((a + 0.5) * w) / 4, v + ((b + 0.5) * w) / 4, 5, 0, TAU);
          g.fill();
        }
      g.globalAlpha = 0.7;
      g.strokeStyle = '#8a2a1c';
      g.lineWidth = 3;
      g.strokeRect(u + 5, v + 5, w - 10, w - 10);
    }
    if (t === 9) {
      g.globalAlpha = 0.78;
      g.fillStyle = '#1c3a3e';
      g.beginPath();
      g.ellipse(u + w / 2, v + w / 2, w * 0.56, w * 0.5, (k * 1.7) % 3, 0, TAU);
      g.fill();
      g.globalAlpha = 0.35;
      g.fillStyle = '#6fa0a0';
      g.beginPath();
      g.ellipse(u + w * 0.42, v + w * 0.4, w * 0.22, w * 0.12, 0.4, 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  for (const p of R.pits) {
    g.fillRect(px(p.x - p.hw), pz(p.z - p.hd), p.hw * 32, p.hd * 32);
  }
  g.restore();
}
// keep a body inside the floor even if it was thrown at the wall
function conf(o) {
  const b = o.body;
  if (!b || o.dead) return;
  const q = b.translation();
  if (bound.depth(q.x, q.z) < 0.1) {
    const m = bound.pull(q.x, q.z, 0.7),
      v = b.linvel();
    b.setTranslation({ x: m.x, y: q.y, z: m.z }, true);
    b.setLinvel({ x: 0, y: v.y, z: 0 }, true);
  } else if (ROOM && o !== PL && !o.fly) {
    const p = ROOM.pit(q.x, q.z, 0.4);
    if (p) {
      const dx = q.x - p.x,
        dz = q.z - p.z,
        ex = p.hw + 0.45 - Math.abs(dx),
        ez = p.hd + 0.45 - Math.abs(dz);
      b.setTranslation(
        ex < ez
          ? { x: p.x + Math.sign(dx || 1) * (p.hw + 0.45), y: q.y, z: q.z }
          : { x: q.x, y: q.y, z: p.z + Math.sign(dz || 1) * (p.hd + 0.45) },
        true,
      );
    }
  }
} // foes stop at the lip of a chasm; the hero can fall in (player.js)
// the sides of ledges and ramps that cannot be walked over, as thin rectangles [x0,x1,z0,z1] for the nav mask and the minimap
function cliffs(R) {
  if (R.cl) return R.cl;
  const o = [],
    G = R.GW,
    T = R.T,
    B = R.BS;
  for (let k = 0; k < G * G; k++) {
    const t = T[k];
    if (t !== 3 && t !== 4) continue;
    const i = k % G,
      j = (k / G) | 0,
      cx = (i + 0.5 - R.ox) * B,
      cz = (j + 0.5 - R.oy) * B;
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const ii = i + dx,
        jj = j + dz,
        m = ii + jj * G,
        tm = ii >= 0 && jj >= 0 && ii < G && jj < G ? T[m] : 0;
      let op;
      if (t === 3)
        op =
          (tm === 3 && R.H[m] === R.H[k]) || (tm === 4 && R.RD[m][0] === -dx && R.RD[m][1] === -dz);
      else {
        const d = R.RD[k];
        op = Math.abs(dx) === Math.abs(d[0]);
      }
      if (!op && tm) {
        const ex = cx + (dx * B) / 2,
          ez = cz + (dz * B) / 2;
        o.push(dx ? [ex, ex, ez - B / 2, ez + B / 2] : [ex - B / 2, ex + B / 2, ez, ez]);
      }
    }
  }
  return (R.cl = o);
}
export const pull = (x, z, m = 2) => (bound ? bound.pull(x, z, m) : { x, z });
function setHome(x, z) {
  home.set(x, 0, z);
  placeLamps();
}
// the four lanterns stand just inside the edge of the floor (a ring in the plaza of the title map)
function placeLamps() {
  const B = bound && (bound.l || (bound.l = bound.local())),
    used = [];
  lamps.forEach((l, i) => {
    const a = (i * TAU) / 4 + TAU / 8,
      k = B ? Math.max(B.ray(a) - (bound.arena ? 2.6 : 3.6), 4) : PLAZA - 1.3;
    l.x = home.x + Math.sin(a) * k;
    l.z = home.z + Math.cos(a) * k;
    const own = bound?.arena && WILD[bound.kind]?.lamps?.[i];
    l.m.visible = l.f.visible = !own; // there the arena has its own fires
    if (own) {
      l.x = home.x + own[0];
      l.z = home.z + own[1];
    }
    if (ROOM && bound === ROOM.shape) {
      const c = ROOM.spawns
        .filter((q) => !q.door && !used.includes(q) && !ROOM.CORE[ROOM.cell(q.x, q.z)])
        .sort(
          (p, q) =>
            Math.abs(
              Math.atan2(Math.sin(Math.atan2(p.x, p.z) - a), Math.cos(Math.atan2(p.x, p.z) - a)),
            ) -
            Math.abs(
              Math.atan2(Math.sin(Math.atan2(q.x, q.z) - a), Math.cos(Math.atan2(q.x, q.z) - a)),
            ),
        )[0];
      if (c) {
        used.push(c);
        const e = bound.edge(c.x, c.z);
        l.x = e.x - e.e.nx * 0.8;
        l.z = e.z - e.e.nz * 0.8;
      }
    }
    /* in a chamber of blocks: against the wall on a block that holds nothing else */ l.m.position.set(
      l.x,
      0,
      l.z,
    );
    l.f.position.set(l.x, 1.88, l.z);
    l.l.position.set(l.x - Math.sin(a) * 0.9, 2.4, l.z - Math.cos(a) * 0.9);
    l.b.setTranslation({ x: l.x, y: 1.2, z: l.z }, true);
  });
}
export function newWorld(seed = (Math.random() * 1e9) | 0, region = -1, area, mode, opt = {}) {
  gen++;
  ARK = '';
  killArena();
  setBound(null);
  for (const f of resetHooks) f();
  REGION = region;
  for (const k of [...chunks.keys()]) drop(k);
  SEED = seed;
  AI = pickArea(region, area);
  lastReg = region;
  lastArea = AI;
  AR = AI < 0 ? NEUTRAL : { ...NEUTRAL, ...AREAS[region % AREAS.length][AI] };
  retint();
  scene.fog.near = AR.fog ? AR.fog[2] : 24;
  scene.fog.far = AR.fog ? AR.fog[3] : 88;
  apply(mixT);
  forced.clear();
  if (!mode) forced.add('0,0');
  setHome(0, 0);
  if (mode === 'chamber') {
    RUD = region % REGIONS() === 0 && !!raw?.wall;
    ROOM = makeRoom({
      seed,
      enter: opt.enter,
      theme: HAZ[areaName()] ?? (hash(5, 5, 55) < 0.5 ? 'spike' : null),
    });
    setBound(ROOM.shape);
    dressRoom(ROOM);
  }
  if (mode !== 'arena') stream(V(), 0, 0, true);
  setPlace(V());
} // mode: 'chamber' = a room of blocks (rooms.js; opt.enter: the side to come in by), 'arena' = nothing yet (makeArena builds the floor), none = the endless map of the title screen
// clears the square the player stands in and lays out the floor of a boss arena there
export function makeArena(p) {
  gen++;
  for (const f of resetHooks) f();
  const i = Math.round(p.x / SIZE),
    j = Math.round(p.z / SIZE);
  killArena();
  iceOn(paint);
  ARK = arenaKind(G);
  for (const k of [...chunks.keys()]) drop(k);
  forced.clear();
  forced.add(key(i, j));
  HI = i;
  HJ = j;
  setHome(i * SIZE, j * SIZE);
  const sh = ARK && arenaShape(ARK);
  setBound(sh ? sh.move(i * SIZE, j * SIZE) : null);
  stream(home, 0, 0, true);
  raster();
  if (WILD[ARK]?.fall) place_.fall = WILD[ARK].fall; // what the wind carries
  ARS = ARK ? buildArena(ARK, home, { scene, paint, ink, baked, puff, inked, shape: bound }) : null;
  if (ARS?.solids.length) {
    ARS.up = ARS.solids.map((s) => {
      const q = { ...s, x: home.x + s.x, z: home.z + s.z };
      q.e = solidDisc(q.x, q.z, q.r, 3);
      return q;
    });
    raster();
  } else if (ARS) ARS.up = [];
  return home;
}

export {
  SEED,
  REGION,
  bound,
  AR,
  lastReg,
  lastArea,
  AI,
  RUD,
  ROOM,
  cliffs,
  ARK,
  HI,
  HJ,
  shade,
  ARS,
  conf,
};
