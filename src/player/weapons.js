/* Weapons found during a run. A weapon replaces the light and heavy attacks; the hero keeps their own special and throw,
   so the same weapon plays differently in different hands. Each has its own moves, status and scaling.
   Add one: a model in models.js (WEAPON) and a row in one of the weapons/weapons*.js lists.
   The code lives in weapons/; this file only re-exports it, so imports elsewhere stay the same.
     weaponMoves.js     the weapon in hand (W, setW), hits, arcs, lines, slams, gusts, the combo kit, delayed effects, slows
     weaponsFirst.js    the first finds (Number Two to Toxic Trait Flail) and their own effects (goo, puddles, boomerang, fissure)
     weaponsClassic.js  Lil Stabbies to Big Back Ballista
     weaponsRare.js     Sheesh Rapier to Encore (Bell Glaive tolls, Eclipse Bow well)
     weaponsJoke.js     Megaphone, banana peels, door shield, spiked wheel, rubber chicken
     weaponRoll.js      stats, grades, affixes, tiers, rolling a found weapon, and WEAPONS (all of them, in order)
     weaponHand.js      putting a weapon in the hero's hand */
export { cur } from './weapons/weaponMoves.js';
import './weapons/weaponsFirst.js';
import './weapons/weaponsClassic.js';
import './weapons/weaponsRare.js';
import './weapons/weaponsJoke.js';
import './weapons/weaponsElemental.js';
export {
  STATS,
  GRADE,
  AFFIX,
  WEAPONS,
  TIER,
  TIER_C,
  rollTier,
  odds,
  inside,
  rollInside,
  makeWeapon,
  dress,
  packWeapon,
  scaling,
} from './weapons/weaponRoll.js';
export { dressHero, takeWeapon, swapWeapon } from './weapons/weaponHand.js';
