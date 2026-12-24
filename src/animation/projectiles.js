// Skill effects: call spawnX(scene, pos, ...) from a move and it plays, stops and cleans up by itself. stepFx() runs them.
// engine.js draws and steps them, shapes.js holds the shapes, and the rest is one function per effect.
export { stepSkillsFx, clearSkillsFx, skillsFxCount, skillsFxCaps } from './projectiles/engine.js';
export { spawnWindBlade, spawnProjectile, spawnBoomerang, shotMesh } from './projectiles/shots.js';
export {
  spawnMagmaPool,
  spawnFrostFreeze,
  spawnPoisonCloud,
  spawnHealAura,
  spawnVoidPortal,
} from './projectiles/areas.js';
export {
  spawnTornado,
  spawnLightningStrike,
  spawnShockwave,
  spawnMeteorDrop,
  spawnSpinSlash,
} from './projectiles/strikes.js';
export {
  spawnVineSnare,
  spawnSkeletonGrab,
  spawnStoneSpikeLine,
  spawnGroundFissure,
  spawnBoneCage,
} from './projectiles/earth.js';
