/* Where the reactive ground comes from in the game: the chamber's ground layout (world/groundLayout.js: bog pools, mud, snow
   drifts, rain puddles) and its bog blocks (world/rooms.js). Kept apart from the rest of surface/ so the library itself needs
   no world, and the lab can feed it patches of its own. */
import { room, areaName, home } from '../world/world.js';
import { SEED } from '../world/stage.js';
import { groundLayout } from '../world/groundLayout.js';

// layout kind -> surface kind, and how murky its water is (bog pools are sick green, rain puddles clear)
const AS = { pool: ['water', 0.85], puddle: ['water', 0], mud: ['mud', 0], drift: ['snow', 0] };
/** the patch list for the chamber that was just built (see memReset() in memory.js) */
export function gamePatches() {
  const out = [];
  for (const q of groundLayout()) {
    const a = AS[q.k];
    if (a) out.push({ k: a[0], x: q.x, z: q.z, rx: q.rx, rz: q.rz, ro: q.ro, murk: a[1] });
  }
  const R = room();
  if (R)
    for (const h of R.hazards)
      if (h.type === 'bog') out.push({ k: 'bog', x: h.x, z: h.z, rx: R.BS / 2, box: true });
  return out;
}
export const gameArea = () => areaName();
export const gameCentre = () => home;
export const gameSeed = () => SEED;
