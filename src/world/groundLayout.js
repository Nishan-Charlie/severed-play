/* The ground of the current chamber: pools, mud, drifts, embers and rain puddles, laid once per build by groundPatches.js
   from the chamber's own floor and kept until the next build. One list feeds everything, so what you see is what acts:
   combat/status.js builds ailments from it, world/chunks.js paints the water into the ground, src/surface/ draws water,
   mud and snow and puts worms on it. */
import { gen, room, bounds, SEED, AR } from './stage.js';
import { home } from './worldPhysics.js';
import { areaName } from './regions.js';
import { trail } from './terrainNoise.js';
import { GROUND, layGround, inside, rng } from './groundPatches.js';

const HALF = 40, // metres from the chamber's centre that are laid out (the same window src/surface/ remembers)
  CELL = 0.5,
  N = (HALF * 2) / CELL,
  open = new Uint8Array(N * N);
let key = '',
  list = [],
  ail = [];

function lay() {
  const R = room(),
    B = bounds(),
    x0 = home.x - HALF,
    z0 = home.z - HALF,
    bogs = [],
    keep = [];
  open.fill(0);
  if (R || B)
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const x = x0 + (i + 0.5) * CELL,
          z = z0 + (j + 0.5) * CELL;
        open[i + j * N] = R ? +(R.code(x, z) === 1 && !R.pit(x, z, 0.5)) : +(B.depth(x, z) < -1.5);
      }
  // paving slabs, posts and plants the room was dressed with (stageDressing.js) close the floor under them
  for (const t of R?.taken || []) {
    const r = t.box ?? t.r,
      i0 = Math.max(0, Math.floor((t.x - r - x0) / CELL)),
      i1 = Math.min(N - 1, Math.floor((t.x + r - x0) / CELL)),
      j0 = Math.max(0, Math.floor((t.z - r - z0) / CELL)),
      j1 = Math.min(N - 1, Math.floor((t.z + r - z0) / CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++)
        if (t.box || Math.hypot(x0 + (i + 0.5) * CELL - t.x, z0 + (j + 0.5) * CELL - t.z) < r)
          open[i + j * N] = 0;
  }
  if (R) {
    for (const h of R.hazards) if (h.type === 'bog') bogs.push(h);
    keep.push({ x: R.entry.x, z: R.entry.z, r: 5 });
    for (const d of R.doors) keep.push({ x: d.x, z: d.z, r: 4 });
    for (const j of R.jars || []) keep.push({ x: j.x, z: j.z, r: 1.2 });
  } else keep.push({ x: home.x, z: home.z, r: 6 });
  const spec = { ...GROUND[areaName()] };
  if (AR?.puddle) spec.puddle = { n: AR.puddle * 10, r: [0.55, 1.25] };
  return layGround(
    { x0, z0, n: N, cell: CELL, open, bogs, keep, trail, wind: rng(SEED ^ 0x2c1b)() * Math.PI * 2 },
    spec,
    SEED ^ 0x5bd1,
  );
}

/** every patch on the ground of the current chamber: [{ k, x, z, rx, rz, ro, ail?, rate? }] (see groundPatches.js) */
export function groundLayout() {
  const k = `${gen}|${SEED}|${home.x}|${home.z}|${!!room()}|${!!bounds()}`;
  if (k !== key) {
    key = k;
    list = lay();
    ail = list.filter((q) => q.ail);
  }
  return list;
}
/** the patches that build an ailment */
export const groundAilments = () => (groundLayout(), ail);
/** is (x, z) under standing water or a snow drift, where no grass grows? */
const BARE = { pool: 1, puddle: 1, drift: 1 };
export const bareAt = (x, z) => groundLayout().some((q) => BARE[q.k] && inside(q, x, z, 1));
export { inside };
