// Barnaby: a banana with a grievance. Peels are traps.
import { THREE, scene, rnd, TAU, dist, yawTo, inked, toon } from '../core/core.js';
import { SW } from '../animation/models.js';
import { puff, sparks, arcFx, sfx } from '../effects/fx.js';
import { G, P, L, has, shake } from '../core/state.js';
import { hit, sweep, burst, foes, heal, thrown, boomerang } from '../combat/combat.js';
import { stun } from '../enemies/enemies.js';
import { solid, mow } from '../world/world.js';
import { num } from '../ui/ui.js';

const YL = 0xffdf4a;
let peels = [];
function peel(x, z) {
  if (solid(x, z)) return;
  const m = thrown('peel', 1.1);
  m.position.set(x, 0.02, z);
  m.rotation.y = rnd(TAU);
  scene.add(m);
  peels.push({ m, t: 0 });
  if (peels.length > 12) peels.shift().m.removeFromParent();
  puff(4, x, 0.2, z, YL, { size: 0.4, up: 1 });
}
export default {
  id: 'barnaby',
  name: 'Barnaby',
  title: 'the Last Banana',
  weapon: 'Bare gloves',
  hp: 90,
  spd: 7.4,
  level: 'Silly and dangerous',
  color: YL,
  unlock: { text: 'Break 60 jars, barrels and crates', goal: 60, value: (s) => s.broken },
  story: 'There were six of them in the bunch. He does not talk about the smoothie.',
  slots: {
    light: ['fist', 'Peel slap', 'Three very quick, very insulting slaps.'],
    heavy: ['slide', 'Slip and slide', 'Slides through enemies and leaves a peel behind.'],
    special: ['peel', 'Hazard', 'Scatters three peels. Whoever steps on one falls over.'],
    throw: ['banana', 'Banana-rang', 'It always comes back. He has asked it not to.'],
  },
  stats: { vig: 10, end: 13, str: 12, dex: 13, int: 6, arc: 10 },
  grades: { str: 'C', dex: 'C' },
  cost: { light: 8, heavy: 22, special: 0 },
  badge: { special: () => (P.cd > 0 ? Math.ceil(P.cd) + 's' : '') },
  ready: (a) => a !== 'special' || !(P.cd > 0),
  reset() {
    peels.forEach((p) => p.m.removeFromParent());
    peels = [];
  },
  onWave() {
    this.reset();
  },
  tick(dt) {
    for (const p of [...peels]) {
      p.t += dt;
      if (p.t < 0.25) continue;
      const e = foes().find((e) => e.st !== 'camp' && dist(e.pos, p.m.position) < e.r + 0.55);
      if (!e) continue;
      peels.splice(peels.indexOf(p), 1);
      p.m.removeFromParent();
      const { x, z } = p.m.position;
      sfx.slip();
      num(x, 2.4, z, 'Slip', '#ffdf4a', 24);
      if (has('potassium')) heal(8, 1);
      if (has('ripe')) burst(x, z, 2.8, 42, YL);
      if (!e.dead) {
        hit(e, 20, rnd(TAU), { kb: 9, color: YL, pierceGuard: 1, heavy: 1 });
        if (!e.dead && !e.boss) stun(e, 1.7);
      }
    }
  },
  light() {
    P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
    P.comboT = 0.7;
    const c = P.combo;
    return {
      dur: c === 2 ? 0.34 : 0.24,
      at: [0.07],
      cancel: 0.16,
      arm: (t) => (c % 2 ? [0.3, 0.9] : SW.h[t < 0.06 ? 0 : 1]),
      armB: c % 2 ? (t) => (t < 0.06 ? [-1.5, -0.1] : [1.2, 0]) : null,
      k: 40,
      mv: 0.35,
      lunge: (t) => (t < 0.14 ? 7 : 0),
      fn() {
        sfx.slap();
        arcFx(P.pos.x, 1.1, P.pos.z, P.yaw, 2.8, c === 2 ? 2.6 : 1.8, YL, {
          flip: c % 2 ? 1 : -1,
          follow: P.pos,
          life: 0.18,
        });
        sweep({ shape: 'arc', r: 2.8, a: c === 2 ? 2.6 : 1.8 }, P.yaw, (e) =>
          hit(e, c === 2 ? 20 : 12, P.yaw, { color: YL, kb: c === 2 ? 12 : 3 }),
        );
      },
    };
  },
  heavy() {
    return {
      dur: 0.6,
      at: [0.02],
      thru: 1,
      lean: -0.9,
      crouch: 0.8,
      mv: 0,
      arm: () => [0.6, -1.8],
      k: 24,
      lunge: (t) => (t < 0.5 ? 21 * (1 - t * 0.9) : 0),
      fn() {
        sfx.slide();
        peel(P.pos.x, P.pos.z);
        P.inv = Math.max(P.inv, 0.3);
      },
      step() {
        puff(2, P.pos.x, 0.15, P.pos.z, YL, { size: 0.4, life: 0.3, up: 1 });
        mow(P.pos.x, P.pos.z, 1);
        for (const e of foes())
          if (!P.hits.has(e) && dist(e.pos, P.pos) < e.r + 1.1) {
            P.hits.add(e);
            hit(e, 28, P.yaw + rnd(-0.8, 0.8), { kb: 13, color: YL, heavy: 1, stun: 0.6 });
          }
      },
    };
  },
  special() {
    P.cd = 4;
    sfx.pop();
    const n = has('bunch') ? 6 : 3;
    return {
      dur: 0.26,
      at: [0.08],
      mv: 0.7,
      arm: () => [0, -1.2],
      k: 26,
      fn() {
        for (let i = 0; i < n; i++) {
          const a = P.yaw + (n === 6 ? (i / 6) * TAU : (i - 1) * 0.75);
          peel(P.pos.x + Math.sin(a) * 2.3, P.pos.z + Math.cos(a) * 2.3);
        }
      },
    };
  },
  throw() {
    return {
      dur: 0.28,
      at: [0.07],
      cancel: 0.18,
      arm: (t) => [t < 0.07 ? 1 : -0.6, 0],
      k: 32,
      mv: 0.7,
      fn() {
        sfx.cut();
        for (const o of has('split2') ? [-0.2, 0.2] : [0])
          boomerang(thrown('banana', 1.2), { dmg: 19, color: YL, yaw: P.yaw + o });
      },
    };
  },
  upgrades: [
    ['bunch', 'The whole bunch', 'common', 1, 'Hazard scatters six peels all around you.'],
    ['ripe', 'Overripe', 'rare', 1, 'Peels explode when stepped on.'],
    ['split2', 'Banana split', 'rare', 1, 'Throw two banana-rangs at once.'],
    ['potassium', 'Potassium', 'common', 1, 'You recover 8 health whenever somebody slips.'],
  ],
};
