// The map: terrain that splits fights, physics bodies, pathfinding, grass, sky and time of day.
// The code is split by job; this file only re-exports it, so imports elsewhere stay the same.
//   worldPhysics.js  the Rapier world, collision groups, floor, solids, capsules
//   stage.js         the current chamber: seed, region, ROOM, bound, edge walls, arena flags, newWorld, makeArena
//   stageDressing.js a chamber's blocks as scenery (ledges, chasms, spikes, cover)   minimap.js  the minimap
//   debris.js        thrown-off pieces, breakable props and what they drop
//   nav.js           half-metre nav grids that travel with the player, the flow field, line of sight
//   terrainNoise.js  deterministic noise, trails, biome lookup
//   sceneryKit.js    shared scenery geometry and materials: rocks, leaves, grass, sway, see-through fading, batching
//   regions.js       regions, areas and their colours
//   chunks.js        building ground squares as you move: scenery, painted ground, grass, streaming
//   daylight.js      sky, sun, time of day, fires and lamps, and stepWorld (run every frame)
export { biomeIndex } from './terrainNoise.js';
export {
  world,
  G_S,
  G_P,
  G_E,
  G_D,
  grp,
  PLAZA,
  SIZE,
  extras,
  marks,
  resetHooks,
  solidDisc,
  solidBox,
  dropSolid,
  home,
  capsule,
} from './worldPhysics.js';
export { raster, solid, open, los, reflow, steps, toward, spotNear, campSpots } from './nav.js';
export { openChest, baked, paint } from './sceneryKit.js';
export { areaName, areaIndex, place_, setPlace, regionName, REGIONS } from './regions.js';
export {
  debris,
  props,
  addDebris,
  dropDebris,
  shatter,
  blast,
  drops,
  breakProp,
} from './debris.js';
export {
  bounds,
  room,
  spikeState,
  groundAt,
  stepAt,
  pitAt,
  hazAt,
  iceAt,
  flat,
  roomSpawn,
  gen,
  arena,
  pull,
  newWorld,
  makeArena,
  arenaNow,
  dropLoose,
} from './stage.js';
import './stageDressing.js';
export { drawMini } from './minimap.js';
export { chunks, forced, mow, stream } from './chunks.js';
export { fires, hemi, sun, nightness, phase, lamps, stepWorld } from './daylight.js';
export { inkWorld as worldInk } from '../core/core.js';
