/* Enemies. A new one needs: a figure in models.js, a row in TYPES, and attacks in ATK.
   The code is split by job; this file only re-exports it, so imports elsewhere stay the same.
     foeData.js     FOE tuning, ATK (every attack), TYPES (every kind), TRAITS
     foeTurns.js    turn-taking, attack slots, idle circling (movement maths in steer.js)
     posture.js     posture, BROKEN and SEVER, weak hits, healer and banner-bearer marks
     foeAttacks.js  telegraphs, strikes and hazards (rings, lines, waves, orbs, lobs, puddles)
     foeBrain.js    spawn, death, stun, wake, and stepEnemy (the camp > alert > idle > wind > act > winded loop)
     slimeWraith.js the Big Slime and the Gallows Wraith: moves (MOVE), grabs, splitting, animation
     bossCommon.js  what the Act I bosses share: data, TYPES rows, talk scenes, reading the player
     rexBoss.js idolBoss.js bossMoves.js   Reactor Rex, the Golden Idol, and their moves */
export { FOE, ATK, TYPES, TRAITS } from './foeData.js';
export { assignTurns } from './foeTurns.js';
export { chip, weak, sever } from './posture.js';
export { pillarFire } from './foeAttacks.js';
import './slimeWraith.js';
import './rexBoss.js';
import './idolBoss.js';
import './bossMoves.js';
export { bossIntro } from './bossCommon.js';
export { spawn, foeDied, removeFoe, stun, wake, begin, stepEnemy } from './foeBrain.js';
