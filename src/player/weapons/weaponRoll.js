// Weapon stats, scaling grades and affixes, chest tiers and rolling a found weapon, and WEAPONS, the full list.
import { pickOne } from '../../core/core.js';
import { P, stat } from '../../core/state.js';
import { W } from './weaponMoves.js';
import { WEAPONS_FIRST } from './weaponsFirst.js';
import { WEAPONS_CLASSIC } from './weaponsClassic.js';
import { WEAPONS_RARE } from './weaponsRare.js';
import { WEAPONS_JOKE } from './weaponsJoke.js';

export const STATS = {
  vig: ['Vigour', '8 more health, better resistance'],
  end: ['Endurance', 'More stamina, faster recovery'],
  str: ['Strength', 'Heavy weapons, breaks guards'],
  dex: ['Dexterity', 'Fast weapons, quicker swings'],
  int: ['Intellect', 'Magic weapons and charms'],
  arc: ['Arcane', 'Status effects build faster, better finds'],
};
export const GRADE = { S: 0.06, A: 0.048, B: 0.036, C: 0.026, D: 0.016, E: 0.008 };
export const AFFIX = {
  keen: ['Keen', 'Critical hits 15% more often'],
  swift: ['Swift', 'Attacks 15% faster'],
  bloody: ['Bloodied', 'Builds bleed', 'bleed'],
  rimed: ['Rimed', 'Builds frostbite', 'frost'],
  venom: ['Venomous', 'Builds poison', 'poison'],
  hexed: ['Hexed', 'Builds curse', 'curse'],
  mighty: ['Mighty', 'Deals 18% more damage'],
  thirsty: ['Thirsty', 'Heals 1 health per hit'],
};
// every weapon, in the order the Weapon Rack lists them
export const WEAPONS = [...WEAPONS_FIRST, ...WEAPONS_CLASSIC, ...WEAPONS_RARE, ...WEAPONS_JOKE];
export const TIER = ['Normal', 'Bronze', 'Gold', 'Legendary'],
  TIER_C = ['#e8e2d4', '#d89a5a', '#ffd24a', '#ff7ae0'];
// tiers roll 62 / 26 / 10 / 2 in a plain chest; luck and Arcane push the roll up. A weapon only appears at its floor tier or above
export const rollTier = (luck = 0) => {
  const r = Math.random() + luck * 0.5 + 0.02 * (stat('arc') - 10);
  return r > 0.98 ? 3 : r > 0.88 ? 2 : r > 0.62 ? 1 : 0;
};
export function makeWeapon(round, luck = 0, notId, tier) {
  const t = tier ?? rollTier(luck),
    w = pickOne(WEAPONS.filter((x) => x.id !== notId && (x.floor || 0) <= t));
  return dress(w.id, t, t > 0 ? pickOne(Object.keys(AFFIX)) : null, Math.floor(round / 2));
}
export function dress(id, tier, affix, lvl) {
  const w = WEAPONS.find((x) => x.id === id);
  return {
    ...w,
    tier,
    affix,
    lvl,
    mult: (1 + 0.13 * tier) * (1 + 0.075 * lvl),
    label: `${TIER[tier]}${affix ? ' ' + AFFIX[affix][0].toLowerCase() : ''}`,
  };
}
export const packWeapon = (w) => w && [w.id, w.tier, w.affix, w.lvl];
// how much the current weapon gains from the hero's stats
export const scaling = () => {
  const g = W ? W.grades : P.hero.grades || {};
  let m = 1;
  for (const k in g) m += GRADE[g[k]] * (stat(k) - 10);
  return Math.max(0.7, m);
};
