// Sheesh Rapier to Encore, the rarer finds, with the Bell Glaive's toll counter and the Eclipse Bow's pull well.
import { V, dist } from '../../core/core.js';
import { SW } from '../../animation/models.js';
import { puff, sparks, ringFx, sfx } from '../../effects/fx.js';
import { P, L, shake, hitstop } from '../../core/state.js';
import { burst, shoot, foes } from '../../combat/combat.js';
import { num } from '../../ui/ui.js';
import { step, spd, line, ahead, arc, slam, W, missile, later } from './weaponMoves.js';

let tolls = 0; // Bell Glaive: swings landed, every fifth tolls a shockwave
// Eclipse Bow: where the orb stops, a pull field drags the crowd to its centre for two seconds, then bursts
function well(q, w) {
  const c = V(q.x, 0, q.z);
  let t = 0;
  ringFx(c.x, c.z, 5.2, w.color, 0.4);
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      for (let i = 0; i < 3; i++) {
        const a = t * 9 + i * 2.1,
          r = 3.4 * (1 - t / 2) + 0.3;
        puff(
          1,
          c.x + Math.sin(a) * r,
          0.4 + i * 0.5,
          c.z + Math.cos(a) * r,
          i ? 0x6b4aa8 : w.color,
          { size: 0.5, life: 0.25, spd: 0.3 },
        );
      }
      for (const e of foes()) {
        const d = dist(e.pos, c);
        if (d < 5.2 && !e.boss) {
          const k = Math.min(7, (5.2 - d) * 2.6) / (e.mass || 1);
          e.kn.x += ((c.x - e.pos.x) / (d || 1)) * k * dt * 6;
          e.kn.z += ((c.z - e.pos.z) / (d || 1)) * k * dt * 6;
        }
      }
      if (t < 2) return false;
      burst(c.x, c.z, 3.4, 70 * w.mult, w.color, { heavy: 1, stun: 0.8 });
      return true;
    },
  });
}
const WEAPONS_RARE = [
  {
    id: 'rapier',
    name: 'Sheesh Rapier',
    kind: 'Rapier',
    floor: 2,
    grades: { dex: 'A' },
    status: null,
    color: 0xffd97a,
    cost: { light: 7, heavy: 24 },
    icons: ['pierce', 'dash'],
    moves: [
      'Sheesh Pokes: Quick narrow thrusts; after a perfect dodge the next thrust is a sure critical',
      'SHEEEESH Lunge: A lunge that runs through a whole line, hardest on the first foe',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: 0.27 * s,
        at: [0.07 * s],
        cancel: 0.17 * s,
        arm: (t) => SW.t[t < 0.06 ? 0 : 1],
        k: 46,
        mv: 0.55,
        lunge: (t) => (t < 0.1 ? 6 : 0),
        fn() {
          sfx.cut();
          const r = P.perfect;
          if (r) {
            P.perfect = false;
            num(P.pos.x, 2.8, P.pos.z, 'Riposte', '#ffe9a8', 24);
          }
          line(c === 2 ? 4.8 : 4.2, 0.9, r ? 34 : c === 2 ? 17 : 13, { kb: 2, big: r });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.62 * s,
        at: [0.26 * s],
        arm: (t) => (t < 0.24 ? [-0.9, 0.5] : SW.t[1]),
        k: 30,
        mv: 0.1,
        lunge: (t) => (t > 0.22 && t < 0.4 ? 24 : 0),
        fn() {
          sfx.dash();
          shake(0.25);
          line(6.2, 1.1, 62, { heavy: 1, kb: 4, sk: 1.5 });
        },
      };
    },
  },
  {
    id: 'gauntlets',
    name: "It's Giving Fire",
    kind: 'Fist weapons',
    floor: 2,
    grades: { str: 'B', dex: 'C' },
    status: null,
    color: 0xff7a2a,
    cost: { light: 8, heavy: 26 },
    icons: ['fist', 'flame'],
    moves: [
      'Hands Rated E: Four punches trailing embers; the fourth hurls them back',
      'Spicy Uppercut: A rising uppercut that stuns and bursts into fire',
    ],
    light() {
      const c = step(4),
        s = spd();
      return {
        dur: (c === 3 ? 0.4 : 0.24) * s,
        at: [0.08 * s],
        cancel: 0.16 * s,
        arm: (t) => SW.t[t < 0.07 ? 0 : 1],
        armB: c % 2 ? () => [0.3, 0.9] : () => [-0.1, 1],
        k: 42,
        mv: 0.5,
        lunge: (t) => (t < 0.12 ? (c === 3 ? 9 : 5) : 0),
        fn() {
          const p = ahead(1.5);
          sfx.hit();
          sparks(c === 3 ? 22 : 10, p.x, 1.1, p.z, 0xff7a2a, { spd: 9, dir: P.yaw, cone: 0.9 });
          puff(5, p.x, 1, p.z, 0xffb347, { size: 0.7, life: 0.3, spd: 2 });
          arc(c === 3 ? 2.7 : 2.3, c === 3 ? 1.9 : 1.5, c === 3 ? 26 : 11, {
            flip: c % 2 ? 1 : -1,
            kb: c === 3 ? 11 : 3,
            heavy: c === 3 ? 1 : 0,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.7 * s,
        at: [0.3 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.28 ? 0 : 1],
        armB: (t) => [0, t < 0.28 ? -0.6 : 1.2],
        k: 24,
        mv: 0.15,
        lunge: (t) => (t > 0.2 && t < 0.34 ? 8 : 0),
        fn() {
          const p = ahead(1.7);
          sparks(40, p.x, 0.8, p.z, 0xff7a2a, { spd: 14 });
          puff(18, p.x, 0.8, p.z, 0xffb347, { spd: 7, up: 6, size: 1, life: 0.5, power: 0.5 });
          slam(p, 2.5, 40, { stun: 1.4, kb: 5 });
        },
      };
    },
  },
  {
    id: 'lanterns',
    name: 'Hot and Cold Lanterns',
    kind: 'Twin lanterns',
    floor: 2,
    grades: { int: 'B', arc: 'C' },
    status: ['frost', 16],
    color: 0x8fe0ff,
    cost: { light: 9, heavy: 28 },
    icons: ['star', 'moon'],
    moves: [
      'Left on Read: Swings alternate: the pale lantern builds frost, the green one builds poison',
      'Double Text Slam: Both lanterns slam down in a small blast',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.4 * s,
        at: [0.15 * s],
        cancel: 0.28 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.14 ? 0 : 1],
        armB: c ? () => [1, 0.1] : () => [-0.9, 0.1],
        k: 30,
        mv: 0.5,
        lunge: (t) => (t < 0.18 ? 3 : 0),
        fn() {
          sfx.swing();
          W.status = c ? ['poison', 17] : ['frost', 17];
          W.color = c ? 0x9ee86a : 0x8fe0ff;
          arc(3, 2.1, 13, { flip: c ? 1 : -1, kb: 3 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.8 * s,
        at: [0.4 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.36 ? 0 : 1],
        armB: (t) => [0.2, t < 0.36 ? -2.2 : 0.2],
        k: 20,
        mv: 0.15,
        fn() {
          W.status = ['frost', 22];
          const p = ahead(2.2);
          slam(p, 2.6, 30, { stun: 0.6 });
          burst(p.x, p.z, 2.2, 18 * W.mult, 0x9ee86a, { heavy: 1, st: [['poison', 22]] });
        },
      };
    },
  },
  {
    id: 'glaive',
    name: 'Push Notification',
    kind: 'Glaive',
    floor: 2,
    grades: { str: 'B', dex: 'C' },
    status: null,
    color: 0xe6c35a,
    cost: { light: 12, heavy: 30 },
    icons: ['moon', 'wave'],
    moves: [
      'Ding Ding Ding: Wide sweeps; every fifth one tolls a ring shockwave',
      'Spam Spin: Two big spinning sweeps',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.46 * s,
        at: [0.18 * s],
        cancel: 0.32 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.16 ? 0 : 1],
        k: 24,
        mv: 0.4,
        lunge: (t) => (t < 0.24 ? 4 : 0),
        fn() {
          sfx.swing();
          arc(4.4, 2.8, 22, { flip: c ? 1 : -1, kb: 4, life: 0.28 });
          if (++tolls % 5 === 0) {
            sfx.horn();
            slam({ x: P.pos.x, z: P.pos.z }, 5.2, 30, { kb: 12, stun: 0.4 });
          }
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.92 * s,
        at: [0.3 * s, 0.58 * s],
        poise: 1,
        arm: (t) => [Math.sin(t * 20) * 2.4, 0],
        k: 28,
        mv: 0.5,
        fn(i) {
          sfx.swing();
          arc(4.6, 6.28, i ? 34 : 26, { kb: i ? 13 : -3, life: 0.3, heavy: i });
        },
      };
    },
  },
  {
    id: 'idolbreaker',
    name: 'Sigma Grindset',
    kind: 'Greatsword',
    floor: 3,
    grades: { str: 'A' },
    status: null,
    color: 0xffb347,
    cost: { light: 16, heavy: 36 },
    icons: ['slam', 'slash'],
    moves: [
      'Grindset Cuts: Heavy cuts that hit up to half again harder on a long kill streak',
      'Sigma Split: A slam that splits the ground in a long line',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.6 * s,
        at: [0.26 * s],
        cancel: 0.44 * s,
        poise: 1,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.24 ? 0 : 1],
        k: 18,
        mv: 0.3,
        lunge: (t) => (t < 0.3 ? 5 : 0),
        fn() {
          sfx.swing();
          arc(4, 2.5, 38 * (1 + Math.min(0.5, (P.streak || 0) * 0.025)), {
            flip: c ? 1 : -1,
            kb: 7,
            life: 0.3,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 1.1 * s,
        at: [0.58 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.54 ? 0 : 1],
        k: 14,
        mv: 0.1,
        fn() {
          sfx.slam();
          shake(0.5);
          hitstop(0.05);
          for (let i = 1; i < 9; i++) {
            const p = ahead(i * 1.25);
            puff(8, p.x, 0.3, p.z, 0xcdb58a, { spd: 5, up: 3, size: 1, power: 0.4 });
            sparks(4, p.x, 0.4, p.z, 0xffb347, { spd: 6 });
            ringFx(p.x, p.z, 1.2, W.color, 0.35);
          }
          line(10, 2.6, 90 * (1 + Math.min(0.5, (P.streak || 0) * 0.025)), {
            heavy: 1,
            kb: 10,
            sk: 2,
            stun: 0.6,
          });
        },
      };
    },
  },
  {
    id: 'ribbons',
    name: 'Ate No Crumbs',
    kind: 'Ribbon whip',
    floor: 3,
    grades: { dex: 'A', arc: 'B' },
    status: ['bleed', 20],
    color: 0xff6fa8,
    cost: { light: 9, heavy: 26 },
    icons: ['thread', 'fan'],
    moves: [
      'Slay Lash: Each lash throws three ribbons in a fan',
      'Left No Crumbs: A full circle of ribbons that drags every enemy in',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.32 * s,
        at: [0.12 * s],
        cancel: 0.22 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.11 ? 0 : 1],
        k: 34,
        mv: 0.6,
        fn() {
          sfx.cut();
          const y = P.yaw;
          for (const o of [0, -0.35, 0.35]) {
            P.yaw = y + o;
            arc(5.6, 0.55, o ? 7 : 9, { flip: c ? 1 : -1, kb: 2, life: 0.2 });
          }
          P.yaw = y;
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.7 * s,
        at: [0.24 * s, 0.42 * s],
        arm: (t) => SW.s[t < 0.22 ? 0 : 1],
        k: 22,
        mv: 0.4,
        fn(i) {
          sfx.swing();
          arc(6.4, 6.28, i ? 26 : 20, { kb: -13, sk: 1.8, life: 0.34 });
        },
      };
    },
  },
  {
    id: 'eclipse',
    name: 'Rent Free Bow',
    kind: 'Bow',
    ranged: 1,
    floor: 3,
    grades: { int: 'A', dex: 'C' },
    status: null,
    color: 0xb28cff,
    cost: { light: 9, heavy: 30 },
    icons: ['arrow', 'moon'],
    moves: [
      'Living Rent Free: Fast piercing arrows that lean toward their mark',
      'Main Event Horizon: An orb that opens a pull field, drags enemies to its centre, then bursts',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.4 * s,
        at: [0.12 * s],
        cancel: 0.3 * s,
        arm: (t) => [0, t < 0.14 ? -0.3 : 0.02],
        k: 32,
        mv: 0.7,
        fn() {
          sfx.shot();
          missile(P.yaw, {
            v: 40,
            life: 0.6,
            n: 30,
            r: 0.3,
            size: 0.15,
            pierce: 1,
            home: 2,
            so: { kb: 3 },
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.72 * s,
        at: [0.22 * s],
        arm: (t) => [0, t < 0.2 ? -0.4 : 0.05],
        k: 26,
        mv: 0.25,
        fn() {
          sfx.gun(1);
          shake(0.2);
          const w = W;
          shoot({
            x: P.pos.x,
            z: P.pos.z,
            yaw: P.yaw,
            v: 20,
            life: 0.7,
            dmg: 0,
            size: 0.5,
            r: 0.5,
            color: w.color,
            opts: { silent: 1 },
            end: (q) => well(q, w),
          });
        },
      };
    },
  },
  {
    id: 'encore',
    name: 'Run It Back',
    kind: 'Mirror blade',
    floor: 3,
    grades: { dex: 'B', int: 'C' },
    status: null,
    color: 0xd6e8ff,
    cost: { light: 11, heavy: 28 },
    icons: ['slash', 'star'],
    moves: [
      'Run It Back: A clean combo; every cut echoes once more a moment later for 60% damage',
      'Double Take: A wide arc, then its echo',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: 0.38 * s,
        at: [0.13 * s],
        cancel: 0.26 * s,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.12 ? 0 : 1],
        k: 32,
        mv: 0.45,
        lunge: (t) => (t < 0.16 ? 5 : 0),
        fn() {
          sfx.cut();
          const y = P.yaw,
            f = c % 2 ? 1 : -1,
            n = c === 2 ? 24 : 18;
          arc(3.6, 2.1, n, { flip: f });
          later(0.25, () => {
            const k = P.yaw;
            P.yaw = y;
            arc(3.6, 2.1, n * 0.6, { flip: -f, life: 0.32 });
            P.yaw = k;
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.8 * s,
        at: [0.34 * s],
        poise: 1,
        arm: (t) => SW.h[t < 0.3 ? 0 : 1],
        k: 22,
        mv: 0.2,
        crouch: 0.92,
        fn() {
          sfx.swing();
          shake(0.2);
          const y = P.yaw;
          arc(4.8, 3.2, 44, { heavy: 1, kb: 8, life: 0.3 });
          later(0.3, () => {
            const k = P.yaw;
            P.yaw = y;
            sfx.swing();
            arc(4.8, 3.2, 26, { heavy: 1, kb: 8, life: 0.4, flip: 1 });
            P.yaw = k;
          });
        },
      };
    },
  },
];

export { WEAPONS_RARE };
