// The map is built in 32 m squares as you move: scenery, painted ground and grass, streamed in ahead and dropped behind.
import RAPIER from 'rapier';
import {
  THREE,
  gfx,
  scene,
  TAU,
  rnd,
  pickOne,
  mesh,
  toon,
  inkWorld as ink,
  inked,
} from '../core/core.js';
import { skin } from '../surface/skin.js';
import { puff } from '../effects/fx.js';
import { floorArt } from './arenas.js';
import { hash, biomeIndex, trail, biomeAt } from './terrainNoise.js';
import { SIZE, PLAZA, world, grp, G_D, fix, home } from './worldPhysics.js';
import { inWall, ox, W2, oz, centreNav, raster } from './nav.js';
import {
  raw,
  CA,
  CO,
  stoneC,
  baked,
  jarG,
  paint,
  jarC,
  pillarG,
  batch,
  blockG,
  mB,
  rockG,
  mR,
  leafG,
  mL,
  inkLeaf,
  trunkG,
  mT,
  tuft,
  gm,
  MX,
} from './sceneryKit.js';
import { EB, BIOMES } from './regions.js';
import { props } from './debris.js';
import { ROOM, bound, ARK, HI, HJ, AR, shade } from './stage.js';
import { groundLayout, bareAt } from './groundLayout.js';

/* ── the endless map ──
   The world is made of 32 m squares. Squares ahead of the player are built a step per frame, squares far behind are dropped. */
export const chunks = new Map(),
  forced = new Set();
const key = (i, j) => i + ',' + j,
  isPlaza = (i, j) => forced.has(key(i, j)) || ((i || j) && hash(i, j, 5) < 0.05);
// Species the scatterer picks from (KayKit Forest Nature Pack, baked by tools/bake_props.py). Weights are for [meadow, ember, pale] regions;
// an area scales a whole family with tf:{oak:2,bare:.3}. 'blob' is the procedural tree. PLAIN models keep their own colours, the rest take the area's leaf or grass colour.
const FAM = {
  oak: [
    ['oakA', 'oakB', 'oakC', 'oakLean'],
    [3, 1.6, 0.4],
  ],
  umbr: [
    ['umbrA', 'umbrC'],
    [1.1, 0.5, 0.3],
  ],
  block: [
    ['blockA', 'blockD'],
    [1, 0.7, 0.2],
  ],
  pine: [
    ['pineS', 'pineM', 'pineT', 'pineLean'],
    [1.3, 0.9, 2.4],
  ],
  bare: [
    ['bareA', 'bareB', 'bareC', 'bareD', 'bareLean'],
    [0.8, 2.2, 3],
  ],
  old: [['dead'], [0, 1.2, 1.6]],
  fir: [
    ['pine', 'pine2'],
    [0, 1.7, 0],
  ],
  blob: [null, [1.3, 0.7, 0.3]],
};
const SHRUB = {
  bushRound: [3, 1.5, 0.6],
  bushLump: [2, 1, 0.5],
  bushTrio: [0.8, 0.5, 0.3],
  bushSpike: [1, 1.5, 1.5],
  bushBlock: [0.6, 0.4, 0.3],
  bushFlat: [1.5, 1, 1],
  berry: [1, 0.8, 0.1],
  bloom: [1, 0.4, 0.2],
  tall: [3, 2, 1],
  fern: [3, 1.5, 0.8],
  sprig: [2, 2, 1.5],
  clump: [2, 1.5, 1],
};
const GROUNDY = new Set(['tall', 'fern', 'sprig', 'clump']),
  PLAIN = new Set(['dead', 'pine', 'pine2', 'bush', 'flower']);
// what a square can hold: weight for each biome (meadow, ember, pale)
const PLACES = {
  ruins: [4.2, 4.2, 4],
  grove: [3, 3, 2],
  boulders: [1.6, 1.6, 2],
  columns: [1, 1.2, 1.6],
  farm: [1.8, 2.6, 0],
  graves: [0.4, 0.8, 3.2],
  camp: [1.6, 1.6, 1.4],
  glade: [1.8, 1.2, 1.2],
};
function build(i, j) {
  const X = i * SIZE,
    Z = j * SIZE,
    H = SIZE / 2;
  let n = 0;
  const r = (a = 1, b) => {
      const v = hash(i * 73 + n, j * 91 + n++ * 7, 31);
      return b === undefined ? v * a : a + v * (b - a);
    },
    one = (a) => a[Math.floor(r() * a.length)],
    bi = biomeIndex(X, Z),
    B = EB[bi],
    plaza = isPlaza(i, j) && !ROOM,
    cl = !!bound && !bound.arena && !i && !j;
  const c = {
      i,
      j,
      X,
      Z,
      bi,
      plaza,
      ark: ARK && Math.abs(i - HI) < 2 && Math.abs(j - HJ) < 2 ? ARK : '',
      ao: [i - HI, j - HJ],
      walls: [],
      rocks: [],
      bodies: [],
      g: new THREE.Group(),
      fires: [],
      step: 0,
      props: [],
    },
    blocks = [],
    stones = [],
    leaves = [],
    trunks = [],
    deco = {};
  c.g.visible = false;
  scene.add(c.g);
  const free = (x, z, m) =>
    Math.abs(x - X) < H - 0.8 &&
    Math.abs(z - Z) < H - 0.8 &&
    trail(x, z) < 0.2 &&
    !(plaza && Math.hypot(x - X, z - Z) < PLAZA + 0.4) &&
    !(cl && Math.hypot(x - X, z - Z) < 8) &&
    !(bound?.arena && bound.depth(x, z) > -9) &&
    !(ROOM && bound.depth(x, z) > -1.4) &&
    !c.walls.some((w) => inWall(w, x, z, m)) &&
    !c.rocks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m) &&
    !c.props.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m * 0.7);
  const seek = (m, x = X, z = Z, s = H - 2) => {
    for (let k = 0; k < 40; k++) {
      const a = x + r(-s, s),
        b = z + r(-s, s);
      if (free(a, b, m)) return [a, b];
    }
    return null;
  };
  const add = (name, x, z, yaw = r(TAU), s = 1, rad = 0) => {
    if (!raw) return;
    (deco[name] || (deco[name] = [])).push([x, 0, z, s, s, s, 0, yaw, 0, '#ffffff']);
    if (rad) c.rocks.push({ x, z, r: rad });
  };
  const wpick = (e) => {
    let v = r(e.reduce((a, b) => a + b[1], 0));
    for (const b of e) if ((v -= b[1]) < 0) return b[0];
    return e[0][0];
  };
  // a colour from a list, paler by mix, with its own small shift in hue, saturation and lightness, so no two neighbours match
  const hue = (list, mix = 0.3, j = 0.12) => {
    CA.set(one(list)).lerp(CO.set('#ffffff'), mix);
    CA.offsetHSL(r(-0.025, 0.025), r(-0.08, 0.04), r(-j, j));
    return '#' + CA.getHexString();
  };
  // one baked model with its own width, depth and height (0.8-1.25 / 0.8-1.4), a small lean (up to 8 degrees) and its own colour
  const put = (name, x, z, o = {}) => {
    if (!raw || !raw[name]) return false;
    const s = o.s ?? 1,
      xz = o.xz ?? 1,
      l = o.lean ?? 1;
    (deco[name] || (deco[name] = [])).push([
      x,
      o.y ?? 0,
      z,
      s * xz * r(0.8, 1.25),
      s * (o.h ?? 1) * r(0.8, 1.4),
      s * xz * r(0.8, 1.25),
      r(-0.14, 0.14) * l,
      o.yaw ?? r(TAU),
      r(-0.14, 0.14) * l,
      o.col ?? '#ffffff',
    ]);
    if (o.rad) c.rocks.push({ x, z, r: o.rad });
    return true;
  };
  const shrubs = Object.entries(SHRUB)
    .filter((e) => raw?.[e[0]])
    .map(([k, v]) => [k, v[bi]]);
  const shrub = (x, z, k) => {
    const g = GROUNDY.has(k);
    put(k, x, z, {
      s: r(0.85, 1.2),
      col: PLAIN.has(k)
        ? '#ffffff'
        : k === 'berry' || k === 'bloom'
          ? hue(B.leaf, 0.6, 0.1)
          : hue(g ? B.grass : B.leaf, 0.15, 0.14),
    });
  };
  // a patch of mixed bushes, ferns and grass clumps: different species side by side, never one repeated
  const patch = (n, spread = 1.8) => {
    const p = shrubs.length && seek(1);
    if (!p) return;
    for (let k = 0; k < n; k++) {
      const a = r(TAU),
        d = Math.sqrt(r()) * spread,
        x = p[0] + Math.sin(a) * d,
        z = p[1] + Math.cos(a) * d;
      if (free(x, z, 0.3)) shrub(x, z, wpick(shrubs));
    }
  };
  const stone = (x, z, q) => {
    c.rocks.push({ x, z, r: q });
    if (raw?.rockA && r() < 0.7)
      return put(one(['rockA', 'rockE', 'rockH', 'rockM', 'rockP']), x, z, {
        s: q * 1.8 * r(0.85, 1.2),
        h: 0.55,
        lean: 1.6,
        y: -0.06 * q,
        col: hue(stoneC, 0, 0.08),
      });
    stones.push([
      x,
      q * 0.35,
      z,
      q * r(0.95, 1.35),
      q * r(0.75, 1.15),
      q * r(0.95, 1.35),
      r(-0.3, 0.3),
      r(TAU),
      r(-0.3, 0.3),
      one(stoneC),
    ]);
  };
  const tree = (x, z, s = 1, f = 0) => {
    c.rocks.push({ x, z, r: 0.38 * s });
    if (raw?.oakA) {
      const fam = wpick(
        Object.entries(FAM).map(([k, v]) => [
          k,
          f ? +(k === 'oak' || k === 'blob') : v[1][bi] * (AR.tf?.[k] ?? 1),
        ]),
      );
      if (fam !== 'blob') {
        const k = one(FAM[fam][0]);
        return put(k, x, z, {
          s: s * (fam === 'fir' ? 0.95 : 1),
          lean: fam === 'pine' || fam === 'bare' ? 1.25 : 1,
          col: PLAIN.has(k) ? '#ffffff' : hue(B.leaf, 0.12, 0.14),
        });
      }
    }
    // the code-built tree: a trunk that bends in two pieces, side branches of different lengths, and a crown of uneven blobs that leans the way the trunk does
    const h = r(2.8, 4.6) * s,
      w = 0.34 * s * r(0.8, 1.3),
      A = [r(-0.2, 0.2), r(-0.2, 0.2)],
      A2 = [r(-0.28, 0.28) - A[0] * 0.5, r(-0.28, 0.28) - A[1] * 0.5],
      l1 = h * r(0.45, 0.6),
      l2 = h - l1,
      up = (a, l) => [
        -Math.sin(a[1]) * l,
        Math.cos(a[0]) * Math.cos(a[1]) * l,
        Math.sin(a[0]) * Math.cos(a[1]) * l,
      ],
      u = up(A, l1),
      v = up(A2, l2),
      mid = [x + u[0], u[1], z + u[2]],
      top = [mid[0] + v[0], mid[1] + v[1], mid[2] + v[2]],
      bark = ['#6d4630', '#5e3d2a', '#7a5238'];
    const wood = one(bark);
    trunks.push(
      [x + u[0] / 2, u[1] / 2 - 0.05, z + u[2] / 2, w, l1 + 0.1, w * 0.85, A[0], 0, A[1], wood],
      [
        mid[0] + v[0] / 2,
        mid[1] + v[1] / 2,
        mid[2] + v[2] / 2,
        w * 0.72,
        l2,
        w * 0.6,
        A2[0],
        0,
        A2[1],
        wood,
      ],
    );
    const blob = (px, py, pz, q) => {
      CA.set(one(B.leaf));
      CA.offsetHSL(r(-0.02, 0.02), r(-0.06, 0.04), r(-0.07, 0.06));
      leaves.push([
        px,
        py,
        pz,
        q * r(0.8, 1.3),
        q * r(0.6, 0.95),
        q * r(0.8, 1.3),
        r(-0.15, 0.15),
        r(3),
        r(-0.15, 0.15),
        '#' + CA.getHexString(),
      ]);
    };
    for (let k = 0, n = Math.floor(r(1, 3.4)); k < n; k++) {
      const a = r(TAU),
        t = r(0.35, 0.85),
        bl = r(0.8, 1.9) * s,
        tz = r(0.7, 1.2),
        bx = x + u[0] * Math.min(1, t * 2) + (t > 0.5 ? v[0] * (t * 2 - 1) : 0),
        by = h * t * 0.9,
        bz = z + u[2] * Math.min(1, t * 2) + (t > 0.5 ? v[2] * (t * 2 - 1) : 0),
        dx = -Math.sin(tz) * Math.cos(a),
        dy = Math.cos(tz),
        dz = Math.sin(tz) * Math.sin(a);
      trunks.push([
        bx + (dx * bl) / 2,
        by + (dy * bl) / 2,
        bz + (dz * bl) / 2,
        w * 0.38,
        bl,
        w * 0.34,
        0,
        a,
        tz,
        wood,
      ]);
      blob(bx + dx * bl, by + dy * bl + 0.2, bz + dz * bl, r(0.5, 1) * s);
    }
    const lx = v[0] + u[0],
      lz = v[2] + u[2],
      ll = Math.hypot(lx, lz) || 1;
    for (let k = 0, n = Math.floor(r(3, 6.5)); k < n; k++) {
      const q = r(0.6, 1.55) * s * (k ? 1 : 1.25),
        d = r(0.1, 0.9),
        o = r(TAU),
        m = k ? r(0.4, 1.3) : 0;
      blob(
        top[0] + (lx / ll) * d + Math.sin(o) * m,
        top[1] + r(-0.45, 1.1),
        top[2] + (lz / ll) * d + Math.cos(o) * m,
        q,
      );
    }
  };
  const jar = (x, z) => {
    const k = raw && r() < 0.62 ? one(['barrel', 'crate', 'keg']) : null,
      t = Math.floor(r(3)),
      m = inked(k ? baked(k) : jarG[t], paint, x, 0, z, c.g);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.47, z)
        .setLinearDamping(0.8)
        .setAngularDamping(1.5),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.46, 0.38)
        .setDensity(0.4)
        .setFriction(0.8)
        .setCollisionGroups(grp(G_D, 15)),
      body,
    );
    const p = { x, z, r: 0.45, m, body, c: k ? '#a8703c' : jarC[t] };
    c.props.push(p);
    props.push(p);
  };
  const fencePost = (x, z, yaw) => {
    if (!raw) return;
    const m = inked(baked('fence'), paint, x, 0, z, c.g);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.47, z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
        .setLinearDamping(2)
        .setAngularDamping(3),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.8, 0.46, 0.1)
        .setDensity(0.6)
        .setFriction(1)
        .setCollisionGroups(grp(G_D, 15)),
      body,
    );
    const p = { x, z, r: 0.6, m, body, c: '#8a5a34' };
    c.props.push(p);
    props.push(p);
  };
  const pillar = (x, z) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    c.g.add(m);
    inked(pillarG, paint, 0, 0, 0, m, ink);
    const p = {
      pillar: 1,
      x,
      z,
      r: 0.8,
      m,
      body: fix(RAPIER.ColliderDesc.cylinder(2, 0.8), x, 2, z),
    };
    c.props.push(p);
    props.push(p);
  };
  // walls lie on straight lines with lanes of at least 3.5 m, and never across a trail
  const wall = (cx, cz, q, x, z, w, d, h) => {
    const s = q % 2,
      o = {
        x: cx + (q === 0 ? x : q === 1 ? z : q === 2 ? -x : -z),
        z: cz + (q === 0 ? z : q === 1 ? -x : q === 2 ? -z : x),
        w: s ? d : w,
        d: s ? w : d,
        h,
      };
    for (let k = -1; k <= 1; k += 0.5) {
      const wx = o.x + (k * o.w) / 2,
        wz = o.z + (k * o.d) / 2;
      if (
        trail(wx, wz) > 0.15 ||
        (bound?.arena && bound.depth(wx, wz) > -8) ||
        (ROOM && bound.depth(wx, wz) > -2) ||
        (cl && Math.hypot(wx - X, wz - Z) < 8)
      )
        return;
    }
    c.walls.push(o);
  };
  const RUIN = [
    (x, z, q) => {
      wall(x, z, q, 0, -2.6, 7, 1.1, 1.6);
      wall(x, z, q, -2.95, 0.5, 1.1, 5.1, 1.4);
    },
    (x, z, q) => wall(x, z, q, 0, 0, 8, 1.2, 1.5),
    (x, z, q) => {
      wall(x, z, q, -2.9, 0, 1.1, 7, 1.5);
      wall(x, z, q, 2.9, 0, 1.1, 7, 1.4);
    },
    (x, z, q) => {
      wall(x, z, q, -2.7, -2.4, 5.2, 1.1, 1.6);
      wall(x, z, q, 2.7, 2.4, 5.2, 1.1, 1.4);
    },
    (x, z, q) => {
      wall(x, z, q, -3.9, 0, 3.8, 1.2, 1.7);
      wall(x, z, q, 3.9, 0, 3.8, 1.2, 1.7);
    },
  ];
  let place = 'plaza';
  if (plaza) {
    for (let k = 0; k < (ARK ? 0 : 5); k++) {
      const a = 0.4 + (k / 5) * TAU,
        x = X + Math.sin(a) * 9,
        z = Z + Math.cos(a) * 9;
      if (!(i || j) && z > 4) continue;
      pillar(x, z);
    }
  } else {
    const W = (k) => (k === 'orchard' ? AR.orch : PLACES[k][bi] * (AR.w[k] ?? 1)),
      ks = [...Object.keys(PLACES), 'orchard'];
    let v = r(ks.reduce((s, k) => s + W(k), 0));
    for (const k of ks)
      if ((v -= W(k)) < 0) {
        place = k;
        break;
      }
    if (cl && place === 'ruins') place = 'glade';
  }
  if (place === 'orchard')
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const x = X + a * 5.6,
          z = Z + b * 5.6;
        if (free(x, z, 2) && r() < 0.9) tree(x + r(-0.3, 0.3), z + r(-0.3, 0.3), r(0.85, 1.05), 1);
      }
  if (place === 'ruins') {
    const q = Math.floor(r(4));
    one(RUIN)(X - 7.5, Z - 7, q);
    one(RUIN)(X + 7.5, Z + 7, Math.floor(r(4)));
    if (r() < 0.5 && c.walls.length <= 3) one(RUIN)(X + (r() < 0.5 ? 7.5 : -7.5), Z, q);
    if (r() < 0.6) add('arms', X + r(-2, 2), Z + r(-2, 2), r(TAU));
    const ob = seek(1.5);
    if (ob && r() < 0.65)
      add(
        one(['obelisk', 'head', 'brokenCol', 'altar']),
        ob[0],
        ob[1],
        r(TAU),
        r(0.85, 1.15),
        0.55,
      );
  }
  if (place === 'grove') {
    for (let k = 0; k < Math.min(16, Math.round(9 * AR.tree)); k++) {
      const p = seek(2.5);
      if (p) tree(p[0], p[1], r(0.9, 1.15));
    }
    for (let k = 0; k < 4; k++) {
      const p = seek(0.8);
      if (p)
        add(
          r() < 0.4 ? 'stump' : bi === 1 ? 'mushT' : 'mushR',
          p[0],
          p[1],
          r(TAU),
          r(0.85, 1.2),
          r() < 0.4 ? 0.45 : 0,
        );
    }
  }
  if (place === 'boulders') {
    for (let k = 0; k < 5; k++) {
      const q = r(0.9, 2.1),
        p = seek(q + 1.9);
      if (p) stone(p[0], p[1], q);
    }
    const sp = seek(1.8);
    if (sp && r() < 0.65) {
      const k = one(['spire', 'rockMesa', 'rockStack']);
      if (
        !put(k, sp[0], sp[1], {
          s: r(0.8, 1.1),
          h: 0.9,
          lean: 0.5,
          rad: k === 'rockMesa' ? 1.5 : k === 'rockStack' ? 1.3 : 0.7,
          col: k === 'spire' ? '#ffffff' : hue(stoneC, 0, 0.06),
        })
      )
        add('spire', sp[0], sp[1], r(TAU), r(0.8, 1.15), 0.7);
    }
  }
  if (place === 'columns')
    for (const a of [-1, 1])
      for (const b of [-1, 0, 1]) {
        const x = X + a * 4.6,
          z = Z + b * 5.4;
        if (free(x, z, 1.6) && r() < 0.85) {
          if (r() < 0.25) add('brokenCol', x, z, r(TAU), 1, 0.65);
          else pillar(x, z);
        }
      }
  if (place === 'farm') {
    const f = r() < 0.5 ? 7 : 6;
    for (const s of [-1, 1])
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        for (const [x, z, y] of [
          [X + k * 2.1, Z + s * f, 0],
          [X + s * f, Z + k * 2.1, Math.PI / 2],
        ])
          if (free(x, z, 0.5)) fencePost(x, z, y);
      }
    for (let a = -1; a <= 1; a++)
      for (let b = -2; b <= 2; b++) {
        const x = X + b * 2 + r(-0.3, 0.3),
          z = Z + a * 2.6 + r(-0.3, 0.3);
        if (free(x, z, 0.3) && r() < 0.75)
          add(r() < 0.2 ? 'jack' : 'pumpkin', x, z, r(TAU), r(0.8, 1.15));
      }
    const lp = seek(1.4);
    if (lp) add('logs', lp[0], lp[1], r(TAU), 1, 0.5);
  }
  if (place === 'graves') {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const x = X + b * 4.3,
          z = Z + a * 4.4;
        if (free(x, z, 1.2) && r() < 0.9)
          add(r() < 0.2 ? 'coffin' : 'grave', x, z, r(-0.12, 0.12), r(0.9, 1.1), 0.4);
      }
    const p = seek(2.6);
    if (p) add(bi === 2 && r() < 0.5 ? 'obelisk' : 'shrine', p[0], p[1], r(TAU), 1, 0.7);
    const t = seek(2.6);
    if (t) tree(t[0], t[1]);
    const q = seek(1);
    if (q) add(r() < 0.4 ? 'altar' : 'ribs', q[0], q[1], r(TAU), 1, 0.5);
    const ch = seek(1.2);
    if (ch && r() < 0.7)
      add(
        one(['charGhost', 'charKeeper', 'charSkeleton', 'charVampire', 'charZombie']),
        ch[0],
        ch[1],
        r(TAU),
        1,
        0.45,
      );
  }
  if (place === 'camp' && free(X, Z, 2)) {
    c.fires.push({ x: X, z: Z });
    add('campRing', X, Z, r(TAU), 1.15);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + r(0.5);
      add('table', X + Math.sin(a) * 4.2, Z + Math.cos(a) * 4.2, a, 0.9, 0.8);
      jar(X + Math.sin(a + 1) * 3.6, Z + Math.cos(a + 1) * 3.6);
    }
    add('arms', X + 2.4, Z - 2.6, r(TAU));
    const lp = seek(1.4);
    if (lp) add('logs', lp[0], lp[1], r(TAU), 1, 0.5);
    const bz = seek(1.2);
    if (bz) add('brazier', bz[0], bz[1], r(TAU), 1, 0.4);
  }
  if (place === 'glade') {
    for (let k = 0; k < 4; k++) patch(Math.floor(r(4, 8)), 2.2);
    for (let k = 0; k < 2; k++) {
      const p = seek(0.8);
      if (p) add(bi === 1 ? 'mushT' : 'mushR', p[0], p[1], r(TAU), r(0.85, 1.2));
    }
  }
  // finishing touches: a few trees at the edges, stones, breakables, bushes/flowers, and lantern/sign posts beside the trail
  if (place !== 'grove')
    for (let k = 0; k < (plaza ? (ARK ? 0 : 26) : Math.round(4 * AR.tree)); k++) {
      const p = seek(plaza ? 1.8 : 2.6, X, Z, H - 1);
      if (p && (plaza || Math.max(Math.abs(p[0] - X), Math.abs(p[1] - Z)) > 9))
        tree(p[0], p[1], r(0.9, 1.2));
    }
  if (!plaza)
    for (let k = 0, n = Math.round((3 + 3 * AR.grass) * (bi === 2 ? 0.6 : 1)); k < n; k++)
      patch(Math.floor(r(3, 7)), 1.9);
  for (let k = 0; k < Math.min(4, Math.round(2 * (AR.w.boulders ?? 1))); k++) {
    const q = r(0.5, 0.95),
      p = seek(q + 1.8);
    if (p && !plaza) stone(p[0], p[1], q);
  }
  for (let k = 0; k < (place === 'ruins' ? 5 : 2); k++) {
    const p = seek(0.8);
    if (p) jar(p[0], p[1]);
  }
  for (let k = 0, t = 0; k < 60 && t < 2; k++) {
    const x = X + r(-H + 2, H - 2),
      z = Z + r(-H + 2, H - 2),
      v = trail(x, z);
    if (v > 0.02 && v < 0.16 && free(x, z, 1.5)) {
      add(t === 1 && r() < 0.45 ? 'sign' : 'post', x, z, r(TAU), 1, 0.2);
      t++;
    }
  }
  for (const w of c.walls) {
    const lx = w.w > w.d,
      L = lx ? w.w : w.d,
      D = lx ? w.d : w.w,
      rows = Math.max(2, Math.round(w.h / 0.52)),
      m = Math.round(L / 1.25),
      h = w.h / rows;
    for (let a = 0; a < rows; a++)
      for (let b = 0; b <= m; b++) {
        const o = ((b - (a % 2 ? 0.5 : 0)) * L) / m - L / 2 + L / m / 2;
        if (o > L / 2 || o < -L / 2 || (a === rows - 1 && r() < 0.42)) continue;
        const bw = Math.min((L / m) * 0.99, L / 2 - Math.abs(o) + L / m / 2);
        CA.set(one(stoneC));
        if (a >= rows - 2 && r() < 0.3) CA.lerp(CO.set(B.leaf[1]), 0.32);
        blocks.push([
          w.x + (lx ? o : r(-0.05, 0.05)),
          h * (a + 0.5),
          w.z + (lx ? r(-0.05, 0.05) : o),
          lx ? bw : D * r(0.94, 1.06),
          h * 0.99,
          lx ? D * r(0.94, 1.06) : bw,
          0,
          r(-0.03, 0.03),
          0,
          '#' + CA.getHexString(),
        ]);
      }
    if (lx && r() < 0.35 && w.h > 1.45 && raw)
      (deco[one(['bannerA', 'bannerB'])] ||= []).push([
        w.x + r(-1, 1),
        0.04,
        w.z + w.d / 2 + 0.1,
        0.72,
        0.72,
        0.72,
        0,
        0,
        0,
        '#ffffff',
      ]);
    for (let k = 0; k < 2; k++)
      if (r() < 0.7) {
        const s = r() < 0.5 ? -1 : 1,
          q = r(0.35, 0.65);
        leaves.push([
          w.x + (lx ? (w.w / 2) * s : r(-0.6, 0.6)),
          q * 0.5,
          w.z + (lx ? r(-0.6, 0.6) : (w.d / 2) * s),
          q * r(0.9, 1.4),
          q * r(0.6, 0.95),
          q * r(0.9, 1.4),
          r(-0.2, 0.2),
          r(3),
          r(-0.2, 0.2),
          hue(B.leaf, 0, 0.08),
        ]);
      }
  }
  for (const w of c.walls)
    c.bodies.push(
      fix(
        RAPIER.ColliderDesc.roundCuboid(w.w / 2 - 0.35, 2.2, w.d / 2 - 0.35, 0.35),
        w.x,
        2.5,
        w.z,
      ),
    );
  for (const w of c.rocks) c.bodies.push(fix(RAPIER.ColliderDesc.cylinder(2, w.r), w.x, 2, w.z));
  batch(c, blockG, mB, blocks);
  batch(c, rockG, mR, stones);
  batch(c, leafG, mL, leaves, inkLeaf);
  batch(c, trunkG, mT, trunks);
  for (const k in deco) batch(c, baked(k), paint, deco[k]);
  c.place = place;
  c.r = r;
  c.one = one;
  return c;
}
/* painted ground, seamless because every stroke depends only on its place in the world */
const GP = [],
  tmp = document.createElement('canvas');
tmp.width = tmp.height = 97;
const tx = tmp.getContext('2d'),
  hexes = (k) => BIOMES.map((b) => new THREE.Color(b[k] instanceof Array ? b[k][0] : b[k])),
  GC = hexes('ground').map((c) => c.getHex(THREE.SRGBColorSpace)),
  PC = hexes('path').map((c) => c.getHex(THREE.SRGBColorSpace)),
  ch = (c, k) => (c >> (16 - 8 * k)) & 255;
function paintGround(c) {
  const t =
    GP.pop() ||
    (() => {
      const v = document.createElement('canvas');
      v.width = v.height = 512;
      const x = new THREE.CanvasTexture(v);
      x.colorSpace = THREE.SRGBColorSpace;
      x.anisotropy = 4;
      const m = mesh(
        new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2),
        skin(toon(0xffffff, { map: x, alphaTest: 0.5 }), 'ground'),
      );
      m.castShadow = false;
      m.removeFromParent();
      return { v, g: v.getContext('2d'), x, m };
    })();
  c.ground = t;
  const g = t.g,
    { X, Z } = c,
    H = SIZE / 2,
    im = tx.createImageData(97, 97);
  // colour is worked out on a coarse lattice for the regions and finely for the trails
  const L = [];
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 8; i++) L.push(biomeAt(X - H + i * 4, Z - H + j * 4));
  for (let j = 0; j < 97; j++)
    for (let i = 0; i < 97; i++) {
      const x = X - H + i / 3,
        z = Z - H + j / 3,
        u = Math.min(7, (i / 12) | 0),
        v = Math.min(7, (j / 12) | 0),
        a = i / 12 - u,
        b = j / 12 - v,
        p = L[v * 9 + u],
        q = L[v * 9 + u + 1],
        s = L[v * 9 + 9 + u],
        w = L[v * 9 + 10 + u],
        k = trail(x, z),
        o = (j * 97 + i) * 4;
      for (let e = 0; e < 3; e++) {
        let y = 0,
          d = 0;
        for (let n = 0; n < 3; n++) {
          const f = (p[n] * (1 - a) + q[n] * a) * (1 - b) + (s[n] * (1 - a) + w[n] * a) * b;
          y += f * ch(GC[n], e);
          d += f * ch(PC[n], e);
        }
        im.data[o + e] = y + (d - y) * k * 0.9;
      }
      im.data[o + 3] = 255;
    }
  tx.putImageData(im, 0, 0);
  const s = 512 / 96;
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(tmp, -s / 2, -s / 2, 97 * s, 97 * s);
  const px = (v) => (v - X + H) * 16,
    pz = (v) => (v - Z + H) * 16;
  for (let a = -1; a <= 4; a++)
    for (let b = -1; b <= 4; b++) {
      const I = Math.floor((X - H) / 8) + a,
        J = Math.floor((Z - H) / 8) + b;
      for (let k = 0; k < 9; k++) {
        const f = (n) => hash(I * 17 + k, J * 13 + n, 77);
        g.globalAlpha = 0.07 + f(0) * 0.09;
        g.strokeStyle = f(1) < 0.55 ? '#fff3cf' : '#3d4a34';
        g.lineWidth = 1.5 + f(4) * 2.5;
        const u = px((I + f(2)) * 8),
          v = pz((J + f(3)) * 8),
          l = 10 + f(5) * 26;
        g.beginPath();
        for (let e = 0; e < 3; e++) {
          g.moveTo(u + e * 7, v + (e % 2) * 5);
          g.quadraticCurveTo(
            u + e * 7 + l * 0.5,
            v - 5 + (e % 2) * 5,
            u + e * 7 + l,
            v + (e % 2) * 5,
          );
        }
        g.stroke();
      }
    }
  // standing water from the chamber's ground layout (groundLayout.js): a wet stain a little wider than the water surface
  // src/surface/ draws on top, so the ground still looks wet when the surface library is off
  for (const q of groundLayout()) {
    if (q.k !== 'pool' && q.k !== 'puddle') continue;
    const R = Math.max(q.rx, q.rz) + 1;
    if (Math.abs(q.x - X) > H + R || Math.abs(q.z - Z) > H + R) continue;
    const u = px(q.x),
      v = pz(q.z);
    g.globalAlpha = 0.35;
    g.fillStyle = q.k === 'pool' ? '#1b2418' : '#1d2a2c';
    g.beginPath();
    g.ellipse(u, v, q.rx * 17.5, q.rz * 17.5, q.ro, 0, TAU);
    g.fill();
    g.globalAlpha = 0.5;
    g.beginPath();
    g.ellipse(u, v, q.rx * 14.5, q.rz * 14.5, q.ro, 0, TAU);
    g.fill();
  }
  const flag = (x, z, w, d, ro) => {
    g.save();
    g.translate(px(x), pz(z));
    g.rotate(ro);
    g.globalAlpha = 0.95;
    g.fillStyle = ['#8e897d', '#827d72', '#99948a', '#76726a'][(Math.random() * 4) | 0];
    g.beginPath();
    g.roundRect(-w * 8, -d * 8, w * 16 - 2, d * 16 - 2, 4);
    g.fill();
    g.globalAlpha = 0.55;
    g.strokeStyle = '#45413b';
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
  };
  if (c.ark && bound?.arena) {
    g.save();
    g.translate(-c.ao[0] * 512, -c.ao[1] * 512);
    floorArt(c.ark, g, bound.local());
    g.restore();
  } else if (c.plaza) {
    g.globalAlpha = 1;
    g.fillStyle = '#7a7062';
    g.beginPath();
    g.arc(256, 256, (PLAZA + 0.4) * 16, 0, TAU);
    g.fill();
    for (let q = 2; q < PLAZA; q += 1.35) {
      const m = Math.max(6, Math.round((q * TAU) / 1.9));
      for (let k = 0; k < m; k++) {
        if (Math.random() < 0.1) continue;
        const a = ((k + ((q * 3) % 1)) / m) * TAU;
        flag(X + Math.sin(a) * q, Z + Math.cos(a) * q, ((q * TAU) / m) * 0.95, 1.28, -a);
      }
    }
    g.globalAlpha = 1;
    g.fillStyle = '#b5352b';
    g.save();
    g.translate(256, 256);
    for (let k = 0; k < 8; k++) {
      g.rotate(TAU / 8);
      g.beginPath();
      g.moveTo(0, -27);
      g.quadraticCurveTo(7, -11, 0, -5);
      g.quadraticCurveTo(-7, -11, 0, -27);
      g.fill();
    }
    g.restore();
  }
  for (const w of c.walls)
    for (let k = 0; k < w.w * w.d * 0.7 + 5; k++)
      flag(
        w.x + rnd(-w.w / 2 - 1.3, w.w / 2 + 1.3),
        w.z + rnd(-w.d / 2 - 1.3, w.d / 2 + 1.3),
        rnd(0.7, 1.2),
        rnd(0.6, 1),
        rnd(-0.15, 0.15),
      );
  if (bound && !bound.arena) shade(g, X, Z);
  t.x.needsUpdate = true;
  t.m.position.set(X, 0, Z);
  c.g.add(t.m);
}
/* grass that sways and can be cut */
function growGrass(c) {
  const { X, Z, r, one } = c,
    H = SIZE / 2,
    B = EB[c.bi],
    items = [],
    cap = Math.round(1400 * Math.min(1, AR.grass));
  let cx = 0,
    cz = 0;
  for (let k = 0; k < 3200 && items.length < cap; k++) {
    if (k % 7 === 0) {
      cx = X + r(-H, H);
      cz = Z + r(-H, H);
    }
    const x = cx + rnd(-1.1, 1.1),
      z = cz + rnd(-1.1, 1.1);
    if (
      Math.abs(x - X) > H ||
      Math.abs(z - Z) > H ||
      (c.plaza && Math.hypot(x - X, z - Z) < PLAZA + 0.7) ||
      (bound && (bound.arena ? bound.depth(x, z) > -3.5 : bound.depth(x, z) < -1.2)) ||
      (ROOM &&
        ((ROOM.code(x, z) > 1 && ROOM.code(x, z) < 5) ||
          ROOM.code(x, z) > 7 ||
          ROOM.pit(x, z, 0.5))) ||
      trail(x, z) > 0.3 ||
      bareAt(x, z) ||
      c.walls.some((w) => inWall(w, x, z, 0.05)) ||
      c.rocks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)
    )
      continue;
    const s = rnd(0.75, 1.4);
    items.push([
      x,
      0,
      z,
      s,
      s * rnd(0.8, 1.2) * AR.gh,
      s,
      0,
      rnd(TAU),
      0,
      pickOne(EB[Math.random() < 0.8 ? c.bi : biomeIndex(x, z)].grass),
    ]);
  }
  c.grass = batch(c, tuft, gm, items, false, false);
  c.tufts = items.map((t) => [t[0], t[2]]);
}
export function mow(x, z, r, test) {
  let n = 0;
  for (const c of chunks.values()) {
    if (!c.grass || Math.abs(x - c.X) > SIZE / 2 + r || Math.abs(z - c.Z) > SIZE / 2 + r) continue;
    let hit = false;
    for (let i = 0; i < c.tufts.length; i++) {
      const t = c.tufts[i];
      if (
        !t ||
        Math.abs(t[0] - x) > r ||
        Math.abs(t[1] - z) > r ||
        Math.hypot(t[0] - x, t[1] - z) > r ||
        (test && !test(t[0], t[1]))
      )
        continue;
      c.tufts[i] = null;
      hit = true;
      c.grass.setMatrixAt(i, MX.makeScale(1, 0.18, 1).setPosition(t[0], 0, t[1]));
      if (n++ < 9)
        puff(1, t[0], 0.4, t[1], EB[c.bi].grass[0], {
          spd: 2.5,
          up: 3,
          size: 0.22,
          life: 0.5,
          grav: 5,
          power: 0.7,
        });
    }
    if (hit) c.grass.instanceMatrix.needsUpdate = true;
  }
  return n;
}
function drop(k) {
  const c = chunks.get(k);
  chunks.delete(k);
  for (const b of c.bodies) world.removeRigidBody(b);
  for (const p of c.props) {
    const i = props.indexOf(p);
    if (i >= 0) {
      props.splice(i, 1);
      world.removeRigidBody(p.body);
    }
  }
  if (c.ground) {
    c.ground.m.removeFromParent();
    GP.push(c.ground);
  }
  c.g.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
  });
  c.g.removeFromParent();
}
// shown once its shaders are ready: a kind of scenery not seen before would stop the game for half a second otherwise
function reveal(c) {
  if (window.__manual) c.g.visible = true;
  else gfx.compile(c.g).then(() => (c.g.visible = true));
}
const advance = (c) => {
  if (c.step === 0) paintGround(c);
  else if (c.step === 1) {
    growGrass(c);
    reveal(c);
  }
  c.step++;
};
const LOAD = 46,
  KEEP = 66,
  BAND = 16,
  band = (i, j) => {
    const x = i * SIZE - SIZE / 2,
      z = j * SIZE - SIZE / 2;
    return (
      x + SIZE > bound.x0 - BAND &&
      x < bound.x1 + BAND &&
      z + SIZE > bound.z0 - BAND &&
      z < bound.z1 + BAND
    );
  },
  away = (i, j, p) =>
    Math.hypot(
      Math.max(0, Math.abs(i * SIZE - p.x) - SIZE / 2),
      Math.max(0, Math.abs(j * SIZE - p.z) - SIZE / 2),
    );
/* Called every frame. Builds toward where the player is heading; all=true finishes everything at once (behind a fade). */
export function stream(p, vx = 0, vz = 0, all = false) {
  const t = { x: p.x + vx * 1.4, z: p.z + vz * 1.4 };
  let changed = false;
  for (const [k, c] of chunks)
    if (away(c.i, c.j, p) > (bound ? 999 : KEEP)) {
      drop(k);
      changed = true;
    }
  for (;;) {
    const wait = [...chunks.values()]
      .filter((c) => c.step < 2)
      .sort((a, b) => away(a.i, a.j, t) - away(b.i, b.j, t))[0];
    if (wait) {
      advance(wait);
      if (!all) break;
      continue;
    }
    const ci = Math.round((bound ? home.x : t.x) / SIZE),
      cj = Math.round((bound ? home.z : t.z) / SIZE),
      R = bound ? 3 : 2;
    let best = null,
      bd = bound ? 1e9 : LOAD;
    for (let a = -R; a <= R; a++)
      for (let b = -R; b <= R; b++) {
        const i = ci + a,
          j = cj + b;
        if (chunks.has(key(i, j)) || (bound && !band(i, j))) continue;
        const d = away(i, j, t);
        if (d < bd) {
          bd = d;
          best = [i, j];
        }
      }
    if (!best) break;
    chunks.set(key(...best), build(...best));
    changed = true;
    if (!all) break;
  }
  const mx = ox + W2,
    mz = oz + W2;
  if (changed || (!bound && (Math.abs(p.x - mx) > 10 || Math.abs(p.z - mz) > 10))) {
    if (!bound) {
      centreNav(p.x, p.z);
    }
    raster();
    return true;
  }
  return false;
}

export { GC, PC, drop, FAM, PLAIN, key };
