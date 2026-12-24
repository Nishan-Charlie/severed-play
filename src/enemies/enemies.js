/* Enemies. A new one needs: a figure in models.js, a row in TYPES, and attacks in ATK.
   The code is split by job; this file only re-exports it, so imports elsewhere stay the same.
     foeData.js     FOE tuning, ATK (every attack), TYPES (every kind), TRAITS
     creatures.js   the reworked enemies: attacks and TYPES rows; creatureMoves.js holds their special moves
     folkFoes.js    the five Blender-made enemies: attacks and TYPES rows
     foeTurns.js    turn-taking, attack slots, idle circling (movement maths in steer.js)
     posture.js     posture, BROKEN and SEVER, weak hits, healer and banner-bearer marks
     foeAttacks.js  telegraphs, strikes and hazards (rings, lines, waves, orbs, lobs, puddles)
     foeBrain.js    spawn, death, stun, wake, and stepEnemy (the camp > alert > idle > wind > act > winded loop)
     slimeWraith.js the Big Slime and the Gallows Wraith: moves (MOVE), grabs, splitting, animation
     bossCommon.js  what the Act I bosses share: data, TYPES rows, talk scenes, reading the player
     bosses/        the mythic bosses, one file each; mythic.js is what they share, pool.js says who comes when
     rexBoss.js idolBoss.js bossMoves.js   Reactor Rex, the Golden Idol, and their moves */
export { ATK, TYPES, TRAITS } from './foeData.js';
export { assignTurns } from './foeTurns.js';
export { chip, weak, sever } from './posture.js';
import './folkFoes.js';
import './slimeWraith.js';
import './rexBoss.js';
import './idolBoss.js';
import './bossMoves.js';
import './bosses/bajie.js';
import './bosses/draugr.js';
import './creatures.js';
export { bossIntro } from './bossCommon.js';
export { spawn, foeDied, removeFoe, stun, wake, begin, stepEnemy } from './foeBrain.js';
