// Juno: six rounds, each stronger than the last
import { rnd, pickOne, dist } from '../core/core.js';
import { puff, sparks, sfx } from '../effects/fx.js';
import { G, P, has, shake, hitstop } from '../core/state.js';
import { shoot, thrown, burst, heal, flash } from '../combat/combat.js';
import { num } from '../ui/ui.js';
const YE = 0xffd76a,
  DMG = [10, 12, 15, 19, 28, 66],
  SPECIAL = ['boom', 'rico', 'leech'];
const load = () => {
  P.ammo = 6;
  P.rounds = Array(6).fill('');
  for (let i = 0; i < 1 + has('lucky'); i++) P.rounds[(Math.random() * 6) | 0] = pickOne(SPECIAL);
};
function fire(spread = 0, mul = 1) {
  const i = 6 - P.ammo,
    kind = P.rounds[i],
    last = i === 5;
  P.ammo--;
  const y = P.yaw + rnd(-spread, spread),
    x = P.pos.x,
    z = P.pos.z,
    c = kind === 'boom' ? 0xff7a2a : kind === 'rico' ? 0x7fd8ff : kind === 'leech' ? 0x8fe07a : YE;
  sfx.gun(last);
  flash(x + Math.sin(y), 1.3, z + Math.cos(y), c, last ? 120 : 50);
  sparks(last ? 26 : 9, x + Math.sin(y) * 1.1, 1.1, z + Math.cos(y) * 1.1, c, {
    dir: y,
    cone: 0.4,
    spd: last ? 18 : 12,
  });
  shake(last ? 0.45 : 0.1);
  P.kn.x -= Math.sin(y) * (last ? 8 : 2);
  P.kn.z -= Math.cos(y) * (last ? 8 : 2);
  P.recoil = 1;
  shoot({
    x,
    z,
    yaw: y,
    v: 44,
    life: 0.5,
    dmg: DMG[i] * mul * (last && has('seventh') ? 1.6 : 1),
    color: c,
    size: last ? 0.24 : 0.12,
    pierce: last,
    bounce: (kind === 'rico' ? 3 : 0) + (has('rico') ? 1 : 0),
    opts: { heavy: last, big: last, kb: last ? 14 : 4 },
    hit: (e, ok) => {
      if (ok && kind === 'leech') heal(6, 1);
    },
    end: (q) => {
      if (kind === 'boom') burst(q.x, q.z, 2.8, 34, c);
    },
  });
}
export default {
  id: 'juno',
  name: 'Juno',
  title: 'the Last Round',
  weapon: 'Six-shot revolver',
  hp: 95,
  spd: 7,
  level: 'Quick to learn',
  color: YE,
  ranged: 1,
  unlock: {
    text: 'Clear 15 chambers across your journeys',
    goal: 15,
    value: (s) => s.chambers || 0,
  },
  story: 'Five warnings and a promise. The town she guarded is gone. The promise is not.',
  slots: {
    light: ['bullet', 'Fire', 'Every round hits harder. The sixth pierces and breaks guards.'],
    heavy: ['fan', 'Fan the hammer', 'Empty the cylinder in one wild burst.'],
    special: [
      'reload',
      'Gambler’s reload',
      'Six rounds, one of them special. A perfect dodge loads one free.',
    ],
    throw: ['knife', 'Skipping knife', 'Bounces between up to four enemies.'],
  },
  stats: { vig: 10, end: 10, str: 9, dex: 13, int: 9, arc: 13 },
  grades: { dex: 'C', arc: 'C' },
  cost: { light: 4, heavy: 22, special: 0 },
  badge: { light: () => (P.using ? '' : P.ammo) },
  pips: () =>
    (!P.using && P.rounds && P.rounds.map((r, i) => (i < 6 - P.ammo ? 'x' : r || 'o'))) || [],
  reset() {
    load();
    P.recoil = 0;
  },
  ready(a) {
    if (a === 'special') return P.ammo < 6;
    if (P.ammo > 0) return true;
    P.buf = 'special';
    P.bufT = 0.3;
    return false;
  },
  perfect() {
    if (P.ammo < 6) {
      P.ammo++;
      num(P.pos.x, 2.9, P.pos.z, '+1 round', '#ffd76a', 18);
    }
  },
  rolled() {
    if (has('dance')) this.perfect();
  },
  tick(dt) {
    P.recoil = Math.max(0, (P.recoil || 0) - dt * 7);
  },
  light() {
    return {
      dur: 0.24,
      at: [0.04],
      cancel: 0.17,
      arm: () => [0, 0.02 - (P.recoil || 0) * 0.6],
      k: 40,
      mv: 0.75,
      fn() {
        fire();
      },
    };
  },
  heavy() {
    const n = P.ammo;
    return {
      dur: 0.12 + n * 0.075 + 0.2,
      at: [...Array(n)].map((_, i) => 0.1 + i * 0.075),
      arm: () => [0, 0.02 - (P.recoil || 0) * 0.7],
      armB: () => [0.6, 0.1],
      k: 40,
      mv: 0.3,
      fn() {
        if (P.ammo > 0) fire(has('slug') ? 0.08 : 0.24, has('slug') ? 1.25 : 0.9);
      },
    };
  },
  special() {
    const D = 0.95 * (has('fast') ? 0.6 : 1);
    sfx.click();
    return {
      dur: D,
      at: [D * 0.35, D * 0.6, D - 0.03],
      arm: () => [-0.2, 0.35],
      armB: () => [0.75, 0.35],
      k: 18,
      mv: 0.6,
      fn(i) {
        sfx.click();
        if (i === 2) {
          load();
          const s = P.rounds.filter(Boolean).length;
          num(P.pos.x, 2.5, P.pos.z, 'Loaded', '#ffd76a', 20);
        }
      },
    };
  },
  throw() {
    sfx.cut();
    return {
      dur: 0.28,
      at: [0.06],
      cancel: 0.18,
      armB: (t) => [t < 0.06 ? -1.2 : 0.5, -0.1],
      k: 36,
      mv: 0.8,
      fn() {
        shoot({
          x: P.pos.x,
          z: P.pos.z,
          yaw: P.yaw,
          v: 26,
          life: 1.5,
          dmg: 18,
          r: 0.35,
          color: 0xdfe6ee,
          mesh: thrown('knife', 1.2),
          spin: 26,
          bounce: 3,
          opts: { kb: 3 },
        });
      },
    };
  },
  upgrades: [
    ['lucky', 'Loaded dice', 'common', 2, 'One more special round in every reload.'],
    ['rico', 'Trick shot', 'rare', 1, 'Every round can bounce to one more enemy.'],
    ['fast', 'Fast hands', 'common', 1, 'Reload 40% faster.'],
    ['seventh', 'Last word', 'rare', 1, 'The sixth round deals 60% more damage.'],
    ['dance', 'Gun dance', 'rare', 1, 'Every roll loads a round.'],
    ['slug', 'Steady wrist', 'common', 1, 'Fanning is far more accurate and hits harder.'],
  ],
};
