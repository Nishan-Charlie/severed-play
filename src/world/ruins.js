// The Ruins, region 1: a kit of baked ruin pieces (Quaternius Ultimate Modular Ruins Pack, CC0, baked by tools/bake_props.py `ruins`; docs/CREDITS.md)
// plus the placement rules that make them look like one overgrown temple instead of scattered props. Pure data in, pure data out:
// nothing here builds meshes or touches the scene, so another module (the chamber generator) decides when to draw and when to free.
//   ruinsKit()            piece ids grouped by role
//   placeRuin(role,x,z,rotY,rng,o)  one placement: instanced items (the `batch` row format of world.js) + collider specs
//   dressRuins(shape,rng,o)         placements for a whole chamber by the rules below
//   ruinBatches(list)     {propId:[rows]} ready for world.js batch(c,baked(id),paint,rows)
//   commitRuin(pl) / dropRuin(handles)  make and free the colliders through world.js solidBox / solidDisc (call raster() afterwards)
// A piece's local +x runs along its length, and rotY turns it like THREE rotation.y does; x,z is the middle of the footprint on the floor.
import { solidBox, solidDisc, dropSolid } from './world.js';

const TAU = Math.PI * 2,
  GRID = 4;
// id: [role, length (local x), depth (local z), height, collider], measured from the baked meshes (props.json).
// collider: 'wall' one box along the length; 'piers' the two side posts of an opening (gap = opening width); 'disc' a round post; 'box' a block; 'arc' a quarter turn.
const P = {
  wall: ['wall', 4, 0.57, 3.1, 'wall'],
  wallMoss: ['wall', 4, 0.6, 3.1, 'wall'],
  wallBroken: ['wall', 4, 0.57, 3, 'wall', 2.2],
  wallLow: ['wall', 4, 1.1, 1.5, 'wall'],
  wallWindow: ['wall', 4, 0.6, 3.1, 'wall'],
  wallHalf: ['wallEnd', 2, 0.57, 3.1, 'wall'],
  curve: ['wallCorner', 4.3, 4, 3.1, 'arc'],
  colTall: ['pillar', 0.8, 0.8, 4.2, 'disc'],
  colMid: ['pillar', 0.8, 0.8, 2.4, 'disc'],
  colStump: ['pillar', 0.8, 0.8, 1.1, 'disc'],
  drum: ['fallen', 1.9, 0.6, 0.6, 'box'],
  colFallen: ['fallen', 3.1, 0.8, 0.8, 'box'],
  archWhole: ['arch', 4, 0.6, 3.2, 'piers', 2.9],
  archBroken: ['arch', 4, 0.6, 3.2, 'piers', 2.9],
  archMoss: ['arch', 4, 0.6, 3.2, 'piers', 2.9],
  doorway: ['doorway', 4, 0.55, 3.3, 'piers', 2.9],
  stairs: ['stairs', 3.4, 3.6, 1.6, 'box'],
  plinth: ['plinth', 2.2, 2.2, 0.77, 'box'],
  statue: ['statue', 1.2, 1.5, 3.4, 'disc'],
  statueBroken: ['statue', 1.8, 0.95, 2.9, 'disc'],
  bricks: ['rubble', 2.5, 2.2, 0.76, 'disc'],
  paving: ['paving', 4, 4, 0.13, null],
  ivyBush: ['overgrowth', 2.7, 2.7, 1.5, null],
};
const ROLES = [
  'wall',
  'wallCorner',
  'wallEnd',
  'pillar',
  'fallen',
  'arch',
  'doorway',
  'stairs',
  'plinth',
  'statue',
  'rubble',
  'paving',
  'overgrowth',
];
export const RUIN_IDS = Object.keys(P);
// the weights are how often a wall module is picked of each kind
const WALLS = [
    ['wall', 5],
    ['wallMoss', 3],
    ['wallBroken', 3],
    ['wallLow', 2],
    ['wallWindow', 1],
  ],
  PILLARS = [
    ['colTall', 4],
    ['colMid', 3],
    ['colStump', 2],
  ],
  ARCHES = [
    ['archWhole', 2],
    ['archBroken', 2],
    ['archMoss', 1],
  ];
const STONE = ['#ffffff', '#f1e9da', '#e2dccc', '#d6d2c4'],
  MOSS = ['#a8c98a', '#98bd7e', '#b4cf92'];

export function ruinsKit() {
  const k = { centre: ['plinth', 'statue', 'statueBroken'] };
  for (const r of ROLES) k[r] = RUIN_IDS.filter((i) => P[i][0] === r);
  k.statue = ['statue', 'statueBroken'];
  return k;
}
export const ruinSize = (id) => ({ len: P[id][1], depth: P[id][2], height: P[id][3] });

const pick = (rng, l) => {
  let s = 0;
  for (const [, w] of l) s += w;
  let t = rng() * s;
  for (const [id, w] of l) {
    t -= w;
    if (t <= 0) return id;
  }
  return l[0][0];
};
const rot = (x, z, y, lx, lz) => [
  x + lx * Math.cos(y) + lz * Math.sin(y),
  z - lx * Math.sin(y) + lz * Math.cos(y),
]; // a local offset to world, the same turn as THREE rotation.y
// about 30% of pieces carry a moss tint on top of their baked colour, the rest a slight warm or cool stone variation
const tint = (rng, mossy) =>
  rng() < mossy ? MOSS[Math.floor(rng() * MOSS.length)] : STONE[Math.floor(rng() * STONE.length)];

// colliders in world space: {k:'box',x,z,hw,hd,yaw,h} goes to solidBox (physics only); {k:'disc',x,z,r,h,nav,phys} goes to solidDisc. Boxes come with nav-only
// discs along them because only discs reach the navigation mask (paths.js does the same for its gate).
function bodies(id, x, z, y) {
  const [, L, D, H, kind, gap] = P[id],
    out = [];
  const disc = (lx, lz, r, h, nav = true, phys = true) => {
    const [a, b] = rot(x, z, y, lx, lz);
    out.push({ k: 'disc', x: a, z: b, r, h, nav, phys });
  };
  const box = (lx, lz, hw, hd, h, yaw = y) => {
    const [a, b] = rot(x, z, y, lx, lz);
    out.push({ k: 'box', x: a, z: b, hw, hd, yaw, h });
    const n = Math.max(1, Math.round((hw * 2) / 1.1));
    for (let i = 0; i < n; i++)
      disc(lx + ((i + 0.5) * 2 * hw) / n - hw, lz, Math.max(hd, 0.4) * 0.95, 0, true, false);
  };
  if (kind === 'wall') box(0, 0, L / 2 - 0.02, D / 2, P[id][5] || H);
  else if (kind === 'piers') {
    const w = (L - gap) / 2,
      c = gap / 2 + w / 2;
    for (const s of [-1, 1]) box(s * c, 0, w / 2, D / 2, H);
  } else if (kind === 'disc') disc(0, 0, Math.max(L, D) / 2 - 0.05, H);
  else if (kind === 'box') box(0, 0, L / 2 - 0.05, D / 2 - 0.05, H);
  else if (kind === 'arc') {
    const R = 4;
    for (const a of [15, 45, 75]) {
      const t = (a * Math.PI) / 180,
        lx = -R * Math.cos(t),
        lz = -R * Math.sin(t);
      const [wx, wz] = rot(x, z, y, lx, lz);
      out.push({
        k: 'box',
        x: wx,
        z: wz,
        hw: R * Math.tan(Math.PI / 12) + 0.12,
        hd: 0.34,
        yaw: y + Math.atan2(-Math.cos(t), -Math.sin(t)),
        h: H,
      });
      disc(lx, lz, 0.75, 0, true, false);
    }
  }
  return out;
}

// one placement. role picks a random id of that role (o.id forces one). o.mossy (0.3): share of pieces with a moss tint. o.y lifts the piece.
// 'statue' stands on a plinth, 'centre' is a stepped plinth with a statue on top (large rooms only, the caller decides), 'doorway' is the exit-gate frame.
export function placeRuin(role, x, z, rotY = 0, rng = Math.random, o = {}) {
  const mossy = o.mossy ?? 0.3,
    items = [],
    mk = (id, dx, dz, dy, s, col, yaw = rotY, sy = s) => {
      const [a, b] = rot(x, z, rotY, dx, dz);
      items.push({
        prop: id,
        m: [a, (o.y || 0) + dy, b, s, sy, s, 0, yaw, 0, col || tint(rng, mossy)],
      });
    };
  let id =
    o.id ||
    (role === 'wall'
      ? pick(rng, WALLS)
      : role === 'pillar'
        ? pick(rng, PILLARS)
        : role === 'arch'
          ? pick(rng, ARCHES)
          : null);
  if (!id) {
    const l = ruinsKit()[role] || [];
    id = l[Math.floor(rng() * l.length)];
  }
  if (role === 'centre') {
    mk('plinth', 0, 0, 0, 2.1, '#d6d2c4', rotY, 1.1);
    mk('plinth', 0, 0, 0.85, 1.45, '#e2dccc', rotY, 1.1);
    mk('statue', 0, 0, 1.7, 1.35, null);
    return {
      role,
      id: 'centre',
      x,
      z,
      rotY,
      items,
      colliders: [{ k: 'disc', x, z, r: 2.2, h: 5, nav: true, phys: true }],
      r: 2.5,
    };
  }
  if (role === 'statue') {
    mk('plinth', 0, 0, 0, 1, '#d6d2c4');
    mk(id, 0, 0, P.plinth[3], 1, null);
    return { role, id, x, z, rotY, items, colliders: [...bodies('plinth', x, z, rotY)], r: 1.3 };
  }
  if (role === 'fallen') {
    mk(id, 0, 0, 0, 1);
    return { role, id, x, z, rotY, items, colliders: bodies(id, x, z, rotY), r: P[id][1] / 2 };
  }
  mk(
    id,
    0,
    0,
    id === 'paving' ? -0.02 : 0,
    id === 'ivyBush' ? 0.85 + rng() * 0.5 : 1,
    id === 'ivyBush' ? '#ffffff' : null,
  );
  return {
    role,
    id,
    x,
    z,
    rotY,
    items,
    colliders: o.noBody ? [] : bodies(id, x, z, rotY),
    r: Math.max(P[id][1], P[id][2]) / 2,
  };
}

export const ruinBatches = (list) => {
  const b = {};
  for (const p of list) for (const i of p.items) (b[i.prop] || (b[i.prop] = [])).push(i.m);
  return b;
};
export const commitRuin = (pl) =>
  pl.colliders.map((c) =>
    c.k === 'box'
      ? solidBox(c.x, c.z, c.hw, c.hd, c.yaw, c.h)
      : solidDisc(c.x, c.z, c.r, c.h, c.nav, c.phys),
  ); // keep the result and give it to dropRuin
export const dropRuin = (hs) => {
  for (const h of hs) dropSolid(h);
};

// ── placement rules ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// dressRuins(shape,rng,o): `shape` is a shapes.js Shape (needs per, at(t), depth(x,z), poly). Options: clear {x,z,r} the fighting area kept empty (default the
// middle, 11 m), large (default: floor over 900 m2) allows a centrepiece, density (1), mossy (.3), inset (2.1) how far the wall line stands inside the edge.
// 1 walls follow the edge in 4 m modules in runs with random breaks; a run ends in a half wall, and broken walls drop rubble and ivy at their feet
// 2 one or two modules become an arch; 3 pillars stand in a row 5 m inside the wall (some broken, some fallen) or in a ring round the fighting area
// 4 a statue on its plinth near the wall; 5 the centrepiece (large rooms) sits just outside the fighting area; 6 a few paving slabs on the 4 m grid
// Nothing is placed inside the clear disc or on top of another placement.
export function dressRuins(shape, rng = Math.random, o = {}) {
  const cl = o.clear || { x: 0, z: 0, r: 11 },
    dens = o.density ?? 1,
    mossy = o.mossy ?? 0.3,
    inset = o.inset ?? 2.1,
    P2 = shape.poly;
  let ar = 0;
  for (let i = 0; i < P2.length; i++) {
    const q = P2[(i + 1) % P2.length];
    ar += P2[i][0] * q[1] - q[0] * P2[i][1];
  }
  ar = Math.abs(ar) / 2;
  const large = o.large ?? ar > 900,
    out = [],
    taken = [];
  const free = (x, z, r, m = 1.2) =>
    shape.depth(x, z) >= r * 0.7 + m &&
    Math.hypot(x - cl.x, z - cl.z) > cl.r + r &&
    !taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r - 0.15);
  const put = (role, x, z, y, opt = {}) => {
    const p = placeRuin(role, x, z, y, rng, { mossy, ...opt });
    if (opt.force || free(x, z, p.r)) {
      out.push(p);
      if (!opt.loose) taken.push({ x, z, r: p.r * 0.9 });
      return p;
    }
    return null;
  };
  // 1 walls: modules of 4 m along the edge, a run is some modules long, a gap is one or two modules
  let t = rng() * GRID,
    run = false,
    left = 0;
  const end = shape.per;
  while (t < end - GRID / 2) {
    const q = shape.at(t + GRID / 2),
      x = q.x - q.nx * inset,
      z = q.z - q.nz * inset,
      yaw = Math.atan2(-q.tz, q.tx);
    if (!run) {
      if (left-- <= 0) {
        run = true;
        left = 2 + Math.floor(rng() * 5);
        const e = put(
          'wallEnd',
          x - (q.tx * GRID) / 2 + q.tx * 1,
          z - (q.tz * GRID) / 2 + q.tz * 1,
          yaw,
        );
        if (e && rng() < 0.7)
          put('pillar', x - (q.tx * GRID) / 2, z - (q.tz * GRID) / 2, 0, {
            id: rng() < 0.6 ? 'colTall' : 'colMid',
          });
      } else t += GRID;
      continue;
    }
    if (--left <= 0) {
      run = false;
      left = 1 + Math.floor(rng() * 2);
      put('wallEnd', x + q.tx * 1, z + q.tz * 1, yaw + Math.PI);
      t += GRID;
      continue;
    }
    const arch = rng() < 0.07 * dens && out.filter((p) => p.role === 'arch').length < 2,
      p = put(arch ? 'arch' : 'wall', x, z, yaw);
    if (p && !arch && /Broken|Low/.test(p.id)) {
      put(
        'rubble',
        x + q.nx * -0.9 + q.tx * (rng() - 0.5) * 2,
        z + q.nz * -0.9 + q.tz * (rng() - 0.5) * 2,
        rng() * TAU,
        { noBody: rng() < 0.4 },
      );
      if (rng() < 0.5)
        put(
          'overgrowth',
          x + q.tx * (rng() - 0.5) * 3 - q.nx * 0.5,
          z + q.tz * (rng() - 0.5) * 3 - q.nz * 0.5,
          rng() * TAU,
          { loose: 1, noBody: 1 },
        );
    } else if (p && rng() < 0.22 * dens)
      put(
        'overgrowth',
        x + q.tx * (rng() - 0.5) * 3 - q.nx * 0.6,
        z + q.tz * (rng() - 0.5) * 3 - q.nz * 0.6,
        rng() * TAU,
        { loose: 1, noBody: 1 },
      );
    t += GRID;
  }
  // 3 pillars: a row paralleling a stretch of wall, or a ring round the fighting area
  const ring = large && rng() < 0.55;
  if (ring) {
    const R = cl.r + 4.2,
      n = Math.round((TAU * R) / 6.5),
      a0 = rng() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU;
      if (rng() < 0.18) continue;
      const x = cl.x + Math.sin(a) * R,
        z = cl.z + Math.cos(a) * R;
      if (rng() < 0.2) put('fallen', x, z, a + Math.PI / 2 + (rng() - 0.5) * 0.5);
      else put('pillar', x, z, 0);
    }
  } else
    for (let row = 0, rows = Math.ceil((large ? 2 : 1) * dens); row < rows; row++) {
      let s = rng() * end;
      const n = 4 + Math.floor(rng() * 4);
      for (let i = 0; i < n; i++, s += 5.2) {
        const q = shape.at(s),
          x = q.x - q.nx * (inset + 3.4 + row * 4.6),
          z = q.z - q.nz * (inset + 3.4 + row * 4.6);
        if (rng() < 0.22)
          put('fallen', x, z, Math.atan2(-q.tz, q.tx) + Math.PI / 2 + (rng() - 0.5) * 0.6);
        else put('pillar', x, z, 0);
      }
    }
  // 4 statues on plinths, facing the middle
  for (let i = 0, n = Math.round((large ? 2 : 1) * dens); i < n; i++) {
    const q = shape.at(rng() * end),
      x = q.x - q.nx * (inset + 2.6),
      z = q.z - q.nz * (inset + 2.6);
    put('statue', x, z, Math.atan2(cl.x - x, cl.z - z) + Math.PI / 2);
  }
  // 5 the centrepiece, just outside the fighting area where the floor is deepest
  if (large) {
    let best = null,
      bd = -1;
    for (let k = 0; k < 40; k++) {
      const a = rng() * TAU,
        R = cl.r + 4.5,
        x = cl.x + Math.sin(a) * R,
        z = cl.z + Math.cos(a) * R,
        d = shape.depth(x, z);
      if (d > bd && free(x, z, 2.6, 2)) {
        bd = d;
        best = { x, z };
      }
    }
    if (best) put('centre', best.x, best.z, (Math.floor(rng() * 4) * Math.PI) / 2);
  }
  // 6 paving slabs on the 4 m grid, in short runs
  for (let k = 0, n = Math.round(3 * dens); k < n; k++) {
    let x = Math.round((cl.x + (rng() - 0.5) * 40) / GRID) * GRID,
      z = Math.round((cl.z + (rng() - 0.5) * 30) / GRID) * GRID;
    const dx = rng() < 0.5 ? GRID : 0,
      dz = dx ? 0 : GRID;
    for (let i = 0, m = 2 + Math.floor(rng() * 3); i < m; i++, x += dx, z += dz)
      put('paving', x, z, (Math.floor(rng() * 4) * Math.PI) / 2, { loose: 1, noBody: 1 });
  }
  return out;
}
