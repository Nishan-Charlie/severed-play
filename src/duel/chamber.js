// The room and the clean start shared by the test modes: ?duel (duel.js) and ?arena (arena/arena.js).
import { G, P, L } from '../core/state.js';
import { newWorld, makeArena, arena, home, phase, reflow } from '../world/world.js';
import { clearField } from '../run/waves.js';
import { resetPlayer } from '../player/player.js';
import { kill as killMesh } from '../effects/fx.js';
import { replay } from '../core/random.js';

export function enterChamber() {
  G.duel = { xp: 0 };
  Object.assign(G, {
    round: 1,
    boss: false,
    sub: false,
    tokens: 1,
    between: false,
    fresh: false,
    away: true,
    buff: {},
    bl: [],
  });
  newWorld(1234, 0, undefined, 'arena');
  makeArena(P.pos); // the Fallen Knight's tilting yard: flat, walled and already built (arenas.js arenaKind)
  arena(true);
  phase(0, true);
}
// an empty room with the hero whole again at its south end
export function resetFight(flasks) {
  replay(); // with a seed set (?debug) every restart is the same fight
  P.act?.end?.();
  clearField();
  for (const o of L.souls) killMesh(o.m);
  L.souls.length = 0;
  document.body.classList.remove('dying');
  Object.assign(G, {
    mode: 'play',
    kills: 0,
    score: 0,
    flawless: 0,
    time: 0,
    clear: 0,
    end: 0,
    slow: 1,
    slowT: 0,
    stop: 0,
    trauma: 0,
    punch: 0,
    hurtFx: 0,
    quest: null,
    walkIn: null,
  });
  Object.assign(P, {
    rip: 0,
    ripA: null,
    air: false,
    leap: null,
    fall: 0,
    streak: 0,
    streakT: 0,
    sprint: false,
  });
  resetPlayer({ flask: flasks });
  P.fm = flasks;
  P.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  P.body.setTranslation({ x: home.x, y: 0.95, z: home.z + 7 }, true);
  P.pos.set(home.x, 0, home.z + 7);
  P.safe = { x: P.pos.x, z: P.pos.z };
  P.yaw = Math.PI;
  reflow(P.pos.x, P.pos.z);
  G.duel.xp = 0;
}
