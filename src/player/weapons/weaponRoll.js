// Weapon stats, scaling grades and affixes, chest tiers and rolling a found weapon, and WEAPONS, the full list.
import { pickOne } from '../../core/core.js';
import { P, stat } from '../../core/state.js';
import { W } from './weaponMoves.js';
import { WEAPONS_FIRST } from './weaponsFirst.js';
import { WEAPONS_CLASSIC } from './weaponsClassic.js';
import { WEAPONS_RARE } from './weaponsRare.js';
import { WEAPONS_JOKE } from './weaponsJoke.js';
import { WEAPONS_ELEMENTAL } from './weaponsElemental.js';

export const STATS = {
  vig: ['Vigour', '8 more health, better resistance'],
  end: ['Endurance', 'More stamina, faster recovery'],
  str: ['Strength', 'Heavy weapons, breaks guards'],
  dex: ['Dexterity', 'Fast weapons, quicker swings'],
  arc: ['Arcane', 'Magic weapons and charms, faster ailments, better finds'],
};
export const GRADE = { S: 0.06, A: 0.048, B: 0.036, C: 0.026, D: 0.016, E: 0.008 };
export const AFFIX = {
  keen: ['Keen', 'Critical hits 15% more often'],
  swift: ['Swift', 'Attacks 15% faster'],
  bloody: ['Bloodied', 'Builds bleed', 'bleed'],
  rimed: ['Rimed', 'Builds frostbite', 'frost'],
  venom: ['Venomous', 'Builds poison', 'poison'],
  hexed: ['Hexed', 'Builds curse', 'curse'],
  charged: ['Charged', 'Builds shock', 'shock'],
  scorching: ['Scorching', 'Builds burn', 'burn'],
  mighty: ['Mighty', 'Deals 18% more damage'],
  thirsty: ['Thirsty', 'Heals 1 health per hit'],
};
// every weapon, in the order the Weapon Rack lists them
export const WEAPONS = [
  ...WEAPONS_FIRST,
  ...WEAPONS_CLASSIC,
  ...WEAPONS_RARE,
  ...WEAPONS_JOKE,
  ...WEAPONS_ELEMENTAL,
];
export const TIER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'],
  TIER_C = ['#d9cdb8', '#6fd95c', '#4db4ff', '#c86bff', '#ffc02e'];
// tiers roll 50 / 28 / 14 / 6 / 2 in a plain chest; luck and Arcane push the roll up. A weapon only appears at its floor tier or above
const CUT = [0, 0.5, 0.78, 0.92, 0.98],
  push = (luck) => luck * 0.5 + 0.02 * (stat('arc') - 10);
export const rollTier = (luck = 0) => {
  const r = Math.random() + push(luck);
  return CUT.findLastIndex((c, i) => !i || r > c);
};
/** the real chance of each tier with this much luck, 0 to 1: what the chest screen shows is what rollTier does */
export const odds = (luck = 0) => {
  const over = CUT.map((c, i) => (i ? Math.min(1, Math.max(0, 1 - c + push(luck))) : 1));
  return over.map((v, i) => v - (over[i + 1] ?? 0));
};
// what a chest of each tier can hold, in percent: a better chest only betters the odds, it promises nothing
const INSIDE = [
  [76, 18, 5, 0.9, 0.1],
  [46, 36, 14, 3.4, 0.6],
  [24, 32, 30, 11.5, 2.5],
  [11, 20, 31, 29, 9],
  [5, 11, 22, 34, 28],
];
export const inside = (chest) => INSIDE[chest].map((v) => v / 100);
export const rollInside = (chest) => {
  let r = Math.random() * 100;
  return Math.max(
    0,
    INSIDE[chest].findIndex((v) => (r -= v) < 0),
  );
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
    mult: (1 + 0.1 * tier) * (1 + 0.075 * lvl),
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
