/* Upgrades. Add an entry here for one every hero can find, or to a hero's own file.
   [id, name, kind (common|rare|cursed), max stacks, text, {apply(), on:{kill,perfect,parry,damage}}] */
import { P, S, G, has, register } from '../core/state.js';
import { heal, burst } from '../combat/combat.js';
import { TEAL } from '../core/core.js';
export const GENERAL = [
  ['might', 'Whetstone', 'common', 99, 'You deal 15% more damage.'],
  [
    'vital',
    'Heartwood',
    'common',
    99,
    'Gain 20 maximum health, and heal that much now.',
    {
      apply() {
        P.max += 20;
        heal(20);
      },
    },
  ],
  ['swift', 'Fox step', 'common', 3, 'You move 8% faster.'],
  ['wind', 'Second wind', 'common', 3, 'Stamina returns 35% faster.'],
  ['step', 'Light feet', 'common', 2, 'Rolling costs 30% less stamina.'],
  ['iron', 'Iron patience', 'common', 2, 'Your parry window is 40% longer.'],
  [
    'breath',
    'Deep flask',
    'common',
    99,
    'One more flask, and refill them to at least three.',
    {
      apply() {
        P.flask = Math.max(3, P.flask + 1);
      },
    },
  ],
  ['luck', 'Magpie charm', 'rare', 4, '10% chance for any hit to deal double damage.'],
  [
    'reap',
    'Gleaner',
    'common',
    3,
    'Felling an enemy restores 4 health.',
    { on: { kill: (e, n) => heal(4 * n) } },
  ],
  [
    'flare',
    'Ember dance',
    'rare',
    3,
    'A perfect dodge bursts around you for 45 damage.',
    { on: { perfect: (e, n) => burst(P.pos.x, P.pos.z, 4, 45 * n, 0xff9a3a) } },
  ],
  [
    'toll',
    'Bell of return',
    'rare',
    3,
    'A parry also strikes everything close for 40 damage.',
    { on: { parry: (e, n) => burst(P.pos.x, P.pos.z, 3.6, 40 * n, 0xffe9b0) } },
  ],
  [
    'bleedE',
    'Bleeding edge',
    'rare',
    3,
    'Every hit builds bleed: a burst of damage based on the enemy’s health.',
  ],
  [
    'rimeE',
    'Rime oil',
    'rare',
    3,
    'Every hit builds frostbite: a freeze, then slowness and 20% more damage taken.',
  ],
  ['venomE', 'Adder oil', 'rare', 3, 'Every hit builds poison: heavy damage over seven seconds.'],
  ['hexE', 'Hexed oil', 'rare', 3, 'Every hit builds curse: the weak die at once and burst.'],
  ['hemorrhage', 'Red harvest', 'common', 1, 'Triggering bleed heals you.'],
  ['deepfreeze', 'Deep freeze', 'common', 1, 'Frostbite freezes for twice as long.'],
  ['rot', 'Rot', 'common', 1, 'Poison deals 60% more damage.'],
  ['doom', 'Doom', 'rare', 1, 'Curse can take enemies below 60% health instead of 40%.'],
  [
    'pouch',
    'Deep pockets',
    'common',
    3,
    'Carry one more throw.',
    {
      apply() {
        P.thr++;
      },
    },
  ],
  ['sling', 'Quick wrist', 'common', 3, 'Throws come back 40% faster.'],
  [
    'glass',
    'Glass vow',
    'cursed',
    1,
    'Deal 80% more damage. Your maximum health is halved.',
    {
      apply() {
        P.max = Math.round(P.max / 2);
        P.hp = Math.min(P.hp, P.max);
      },
    },
  ],
  [
    'wrath',
    'Red banner',
    'cursed',
    1,
    'Deal 45% more damage. One more enemy may attack at the same time.',
  ],
  [
    'bonk',
    'Rubber mallet',
    'common',
    1,
    'Heavy hits and stuns send foes flying twice as far with a squeaky bonk.',
  ],
  [
    'drama',
    'Dramatic exit',
    'rare',
    1,
    'Felled enemies launch skyward in pieces and always have a parting complaint.',
  ],
];
export const all = []; // every known upgrade as objects
export function addUpgrades(list, hero) {
  for (const [id, name, kind, max, text, x = {}] of list) {
    all.push({ id, name, kind, max, text, hero, ...x });
    if (x.on) register(id, x.on);
  }
}
addUpgrades(GENERAL);
export const byId = (id) => all.find((u) => u.id === id);
export function offer(n = 3) {
  const pool = all.filter((u) => (!u.hero || u.hero === G.hero) && has(u.id) < u.max),
    out = [],
    W = (u) => ({ common: 3, rare: 2, cursed: 1, charm: 2.2 })[u.kind] * (u.hero ? 1.7 : 1);
  // every choice includes at least one charm, so an automatic attack is always on offer
  const ch = pool.filter((u) => u.kind === 'charm');
  if (ch.length) out.push(ch[(Math.random() * ch.length) | 0]);
  while (out.length < n && out.length < pool.length) {
    const left = pool.filter(
      (u) => !out.includes(u) && !(u.kind === 'cursed' && out.some((o) => o.kind === 'cursed')),
    );
    let r = Math.random() * left.reduce((s, u) => s + W(u), 0);
    out.push(left.find((u) => (r -= W(u)) < 0) || left[0]);
  }
  return out.sort(() => Math.random() - 0.5);
}
export function take(u) {
  S.U[u.id] = has(u.id) + 1;
  u.apply?.();
}
// Bond keepsakes: given by a good streamer at five hearts (src/quests.js). hero 'bond' keeps them out of every keepsake offer.
addUpgrades(
  [
    [
      'teacup',
      'Warm Teacup',
      'rare',
      1,
      'Flasks heal 30% more. It is always exactly the right temperature.',
      {
        apply() {
          P.mheal = (P.mheal || 1) * 1.3;
        },
      },
    ],
    [
      'framecharm',
      'Frame Perfect Charm',
      'rare',
      1,
      'A perfect dodge restores 14 stamina and a little health.',
      {
        on: {
          perfect: (e, n) => {
            P.sta = Math.min(P.staM, P.sta + 14 * n);
            heal(2 * n);
          },
        },
      },
    ],
    [
      'glasses',
      "Granny's Glasses",
      'rare',
      1,
      'A parry restores 6 health. You see everything clearly, down to the stitches.',
      { on: { parry: (e, n) => heal(6 * n) } },
    ],
    [
      'patchnotes',
      'Patch Notes',
      'rare',
      1,
      'You deal 8% more damage. Version 1.0.1, nothing important.',
      {
        apply() {
          P.mdmg = (P.mdmg || 1) * 1.08;
        },
      },
    ],
  ],
  'bond',
);
