/* The surface library wired into the game. main.js calls surfaceWarm() during start-up and surfaceStep() every frame;
   everything else arrives by event: 'foot' (pose.js, a foot planted), 'burst' (combat.js, an explosion), 'sever' and
   'posture-break' (enemies). A new chamber is noticed by the world's build counter, so stage.js needs no hook. */
import { G, P, L } from '../core/state.js';
import { bus } from '../core/events.js';
import { U as WIND } from '../world/air.js';
import { gen } from '../world/stage.js';
import { sun } from '../world/daylight.js';
import { gamePatches, gameArea, gameCentre, gameSeed } from './sources.js';
import { renderer } from '../core/core.js';
import { newWorld } from '../world/world.js';
import * as surface from './surface.js';
import { setArea, touch, foot, step, warm, setQuality, setWalkers, SU } from './surface.js';

let built = -1,
  round = -1,
  lx = 0,
  lz = 0,
  air = false;
const walkers = [];

bus.on('foot', (f, x, z) => foot(f, x, z));
bus.on('burst', (x, z, r) => touch('hit', x, z, { scale: Math.max(0.5, r / 1.6) }));
bus.on('sever', (e) => e?.pos && touch('fall', e.pos.x, e.pos.z, { power: 1.2 }));
bus.on('posture-break', (e) => e?.pos && touch('hit', e.pos.x, e.pos.z, { scale: 0.55 }));

/** once a frame from main.js, after the world has stepped */
export function surfaceStep(dt) {
  if (gen !== built || (G.round || 0) !== round) {
    built = gen;
    round = G.round || 0;
    const c = gameCentre();
    setArea(gameArea(), gamePatches(), c.x, c.z, gameSeed());
  }
  setQuality();
  // rolls drag a trench; landing from a jump stamps the ground
  const p = P.pos;
  if (p && G.mode === 'play') {
    if (P.st === 'roll') touch('roll', p.x, p.z, { to: { x: lx, z: lz } });
    if (air && !P.air) touch('fall', p.x, p.z, { power: 0.7 });
    air = !!P.air;
    lx = p.x;
    lz = p.z;
  }
  // the hero and the nearest few foes scare worms
  walkers.length = 0;
  if (p) walkers.push(p);
  for (const e of L.enemies) {
    if (walkers.length >= 7) break;
    if (!e.dead && e.pos) walkers.push(e.pos);
  }
  setWalkers(walkers);
  SU.sWind.value.set(WIND.wd.value.x, WIND.wd.value.y, WIND.wg.value);
  if (sun?.target) {
    const x = sun.position.x - sun.target.position.x,
      z = sun.position.z - sun.target.position.z,
      l = Math.hypot(x, z) || 1;
    SU.sLight.value.set(x / l, z / l);
  }
  step(dt, G.t || 0);
}
/** during start-up warm-up, with the game's render function */
export const surfaceWarm = (render) => warm(render);
/** for tests (window.severed.surface): the library, plus a way to build a chamber in a chosen region and area */
export const surfaceDebug = {
  ...surface,
  renderer,
  gamePatches,
  chamber: (region, area, seed = 77) => newWorld(seed, region, area, 'chamber'),
};
