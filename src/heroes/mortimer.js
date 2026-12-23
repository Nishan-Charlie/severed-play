// Mortimer: a skeleton who treats his own body as equipment
import { rnd, TAU } from '../core/core.js';
import { SW } from '../animation/models.js';
import { puff, sparks, arcFx, sfx } from '../effects/fx.js';
import { G, P, has, shake, slowmo } from '../core/state.js';
import { hit, sweep, burst, shoot, thrown, boomerang } from '../combat/combat.js';
import { num } from '../ui/ui.js';
const BO = 0xf3ead2;
let risen = false;
export default {
  id: 'mortimer',
  name: 'Mortimer',
  title: 'the Twice Buried',
  weapon: 'His own left femur',
  hp: 85,
  spd: 6.6,
  level: 'Forgiving',
  color: BO,
  unlock: { text: 'Defeat the Fallen Knight', goal: 1, value: (s) => s.bosses.knight || 0 },
  story:
    'They buried him with honours, then again with a heavier stone. He has notes on both ceremonies.',
  slots: {
    light: ['bone', 'Femur', 'Two honest swings with a leg he was not using.'],
    heavy: ['skull', 'Lose your head', 'Throws his skull. It explodes, then grows back.'],
    special: ['pile', 'Fall apart', 'Collapse into an untouchable heap, then burst back up.'],
    throw: ['rib', 'Bone-merang', 'A rib that flies out and comes back.'],
  },
  stats: { vig: 12, end: 10, str: 12, dex: 9, int: 10, arc: 14 },
  grades: { str: 'C', arc: 'C' },
  cost: { light: 12, heavy: 26, special: 0 },
  badge: { special: () => (P.cd > 0 ? Math.ceil(P.cd) + 's' : '') },
  ready: (a) => a !== 'special' || !(P.cd > 0),
  reset() {
    risen = false;
  },
  onWave() {
    risen = false;
  },
  lastStand() {
    if (risen) return false;
    risen = true;
    P.hp = Math.round(P.max * (has('coffin') ? 0.7 : 0.35));
    P.inv = 1.6;
    slowmo(0.3, 0.6);
    num(P.pos.x, 2.8, P.pos.z, 'Not yet', '#f3ead2', 32);
    burst(P.pos.x, P.pos.z, 4, 40, BO);
    return true;
  },
  light() {
    P.combo = P.comboT > 0 ? (P.combo + 1) % 2 : 0;
    P.comboT = 0.9;
    const s = SW[P.combo ? 'b' : 'h'];
    return {
      dur: 0.38,
      at: [0.13],
      cancel: 0.27,
      arm: (t) => s[t < 0.12 ? 0 : 1],
      k: 26,
      mv: 0.35,
      lunge: (t) => (t < 0.2 ? 5 : 0),
      fn() {
        sfx.swing();
        arcFx(P.pos.x, 1.05, P.pos.z, P.yaw, 3.2, 2.3, BO, {
          flip: P.combo ? 1 : -1,
          follow: P.pos,
        });
        sweep({ shape: 'arc', r: 3.2, a: 2.3 }, P.yaw, (e) =>
          hit(e, 20, P.yaw, { color: BO, kb: 7 }),
        );
      },
    };
  },
  heavy() {
    return {
      dur: 0.62,
      at: [0.24, 0.55],
      arm: (t) => (t < 0.22 ? [0.2, -2.2] : [0, 0.2]),
      k: 24,
      mv: 0.3,
      fn(i) {
        const h = P.fig.head;
        if (i) {
          h.visible = true;
          puff(8, P.pos.x, 1.6, P.pos.z, BO, { size: 0.4 });
          return;
        }
        h.visible = false;
        sfx.dash();
        for (const o of has('skullx') ? [-0.22, 0, 0.22] : [0])
          shoot({
            x: P.pos.x,
            z: P.pos.z,
            yaw: P.yaw + o,
            v: 21,
            life: 0.62,
            dmg: 10,
            r: 0.4,
            color: BO,
            mesh: thrown('skull', 1),
            spin: 14,
            opts: { heavy: 1 },
            end: (q) => burst(q.x, q.z, 3, o ? 30 : 52, 0xffb060, { heavy: 1 }),
          });
      },
      end() {
        P.fig.head.visible = true;
      },
    };
  },
  special() {
    sfx.break();
    P.inv = 1.15;
    P.cd = 7 * (has('grin') ? 0.6 : 1);
    puff(20, P.pos.x, 0.5, P.pos.z, 0xd9cba8, { spd: 3, size: 0.7, power: 0.5 });
    return {
      dur: 1.1,
      at: [1],
      mv: 0.35,
      crouch: 0.22,
      poise: 1,
      fn() {
        burst(P.pos.x, P.pos.z, 4.2, 60, BO, { heavy: 1, stun: 1.4 });
        shake(0.4);
      },
    };
  },
  throw() {
    return {
      dur: 0.32,
      at: [0.08],
      cancel: 0.2,
      arm: (t) => [t < 0.08 ? 1 : -0.6, 0],
      k: 30,
      mv: 0.6,
      fn() {
        sfx.cut();
        boomerang(thrown('rib', 1.2), {
          dmg: has('marrow') ? 30 : 18,
          color: BO,
          r: has('marrow') ? 1 : 0.7,
        });
      },
    };
  },
  upgrades: [
    ['marrow', 'Good marrow', 'common', 1, 'The bone-merang is wider and hits 65% harder.'],
    ['grin', 'Practised collapse', 'common', 1, 'Fall apart is ready 40% sooner.'],
    [
      'coffin',
      'Heavier stone',
      'rare',
      1,
      'Once each wave he already returns from death. Now he returns with twice the health.',
    ],
    ['skullx', 'Three heads', 'rare', 1, 'Lose your head throws three skulls. Do not ask.'],
  ],
};
