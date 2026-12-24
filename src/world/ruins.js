// The Ruins, region 1: a kit of baked ruin pieces (Quaternius Ultimate Modular Ruins Pack, CC0, baked by tools/bake_props.py `ruins`; docs/CREDITS.md)
// plus the placement rules that make them look like one overgrown temple instead of scattered props. Pure data in, pure data out:
// nothing here builds meshes or touches the scene, so another module (the chamber generator) decides when to draw and when to free.
//   ruinsKit()            piece ids grouped by role
//   placeRuin(role,x,z,rotY,rng,o)  one placement: instanced items (the `batch` row format of world.js) + collider specs
//   (dressRuins / ruinBatches / commitRuin / dropRuin, the old whole-chamber placer, are in archive/src/world/ruins.js)
// A piece's local +x runs along its length, and rotY turns it like THREE rotation.y does; x,z is the middle of the footprint on the floor.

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
