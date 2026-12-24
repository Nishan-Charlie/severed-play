// One weapon built round each element: Shock Value (lightning), Hot Mess (fire), Past Its Prime (rot), Cold Shoulder (frost)
// and the Cursed Comment Section (curse), with the lightning strikes, lava pools, stink trail, ice nova and hexes only they use.
import { V, TAU, rnd, clamp, dist, yawTo, scene } from '../../core/core.js';
import { SW } from '../../animation/models.js';
import { puff, sparks, cutFx, ringFx, sfx } from '../../effects/fx.js';
import { P, L, shake, hitstop, aim } from '../../core/state.js';
import { foes, near } from '../../combat/combat.js';
import { groundAt } from '../../world/world.js';
import { bolt } from '../../combat/status.js';
import {
  W,
  setW,
  spd,
  step,
  lite,
  ender,
  endCombo,
  rolled,
  firstHit,
  sw,
  arc,
  line,
  slam,
  ahead,
  missile,
  later,
  strike,
  slowE,
  hump,
  onFloor,
} from './weaponMoves.js';
import {
  spawnLightningStrike,
  spawnMagmaPool,
  spawnPoisonCloud,
  spawnFrostFreeze,
  spawnVoidPortal,
  shotMesh,
} from '../../animation/projectiles.js';

// lightning out of the sky onto one spot
function thunder(p, n, o = {}) {
  const x = p.x,
    z = p.z;
  spawnLightningStrike(scene, V(x, groundAt(x, z), z), 0.4);
  sparks(16, p.x, 0.4, p.z, W.color, { spd: 11 });
  sfx.pew?.(1);
  slam(p, 1.9, n, { kb: 4, ring: 0, ...o });
}
// a patch on the ground that hurts whoever stands in it
function pool(c, r, life, n, [a, b], o = {}) {
  const w = W;
  let t = 0,
    tick = 0.25;
  const at = onFloor(c);
  if (o.fx === 'cloud') spawnPoisonCloud(scene, at, r, life);
  else if (o.fx !== 'none') spawnMagmaPool(scene, at, r, life);
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      tick -= dt;
      if (Math.random() < dt * r * 5) {
        const q = rnd(TAU),
          d = Math.sqrt(Math.random()) * r;
        puff(1, c.x + Math.sin(q) * d, 0.2, c.z + Math.cos(q) * d, Math.random() < 0.6 ? a : b, {
          up: 2.2,
          size: 0.6,
          life: 0.5,
          spd: 0.4,
          power: 0.7,
        });
      }
      if (tick <= 0) {
        tick = 0.5;
        const k = W;
        setW(w);
        for (const e of near(c.x, c.z, r, false)) {
          strike(e, n, rnd(TAU), { kb: 0, silent: 1, sk: o.sk ?? 0.8 });
          if (o.slow) slowE(e, 'pool', o.slow, 0.6);
        }
        setW(k);
      }
      return t >= life;
    },
  });
}

const WEAPONS_ELEMENTAL = [
  {
    id: 'stormfork',
    name: 'Shock Value',
    kind: 'Storm trident',
    floor: 1,
    grades: { dex: 'B', arc: 'C' },
    status: ['shock', 20],
    color: 0xffe34a,
    cost: { light: 9, heavy: 28 },
    icons: ['pierce', 'bolt'],
    moves: [
      'Bad News: Two long jabs, then a sweep; every one builds shock',
      'Under the Weather: Raise the fork and lightning strikes the three nearest foes',
      'Main Power: Light, light, then heavy: a lunge that sends a bolt jumping through the whole crowd',
      'Static: Jab right after a roll to lunge through the line',
    ],
    light() {
      const s = spd();
      if (rolled()) {
        firstHit();
        return sw(s, {
          clip: 'dash',
          d: 0.38,
          at: 0.1,
          cn: 0.26,
          p0: [0.9, 0.3],
          p1: [0, 0],
          tw: [0.6, -0.4],
          l1: 0.6,
          ln: 17,
          lb: 0.1,
          lt: 0.12,
          k: 46,
          mv: 0.1,
          snd: sfx.dash,
          go() {
            line(6.6, 1.2, 15, { kb: 6, hs: 0.05, sh: 0.2, sk: 1.4 });
          },
        });
      }
      const c = lite(3);
      if (c < 2)
        return sw(s, {
          clip: c ? 'poke2' : 'poke1',
          d: 0.3,
          at: 0.11,
          cn: 0.2,
          p0: [0.6, 0.1],
          p1: [0, 0],
          tw: c ? [-0.5, 0.4] : [0.5, -0.4],
          ln: 5,
          lt: 0.08,
          k: 36,
          snd: sfx.swing,
          go() {
            const p = ahead(4.6);
            sparks(6, p.x, 1.1, p.z, W.color, { dir: P.yaw, cone: 0.7, spd: 8 });
            line(5.2, 1.3, 11, { kb: 2, hs: 0.02 });
          },
        });
      return sw(s, {
        clip: 'sweep',
        d: 0.42,
        at: 0.16,
        cn: 0.28,
        p0: SW.h[0],
        p1: SW.h[1],
        tw: [0.9, -0.9],
        ln: 5,
        r: 4.5,
        a: 2.5,
        n: 14,
        flip: -1,
        kb: 6,
        stun: 0.25,
        hs: 0.04,
        snd: sfx.swing,
      });
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return sw(s, {
          clip: 'impale',
          d: 0.52,
          at: 0.22,
          cn: 0.36,
          poise: 1,
          p0: [1, 0.8],
          p1: [0, 0],
          tw: [1, -0.6],
          l1: 0.7,
          ln: 16,
          lb: 0.12,
          lt: 0.12,
          k: 42,
          mv: 0.1,
          snd: sfx.dash,
          go() {
            line(6.6, 1.4, 26, { heavy: 1, kb: 6, stun: 0.5, hs: 0.08, sh: 0.3, sk: 2 });
            // from the points of the fork to one body after another
            let at = ahead(4.5);
            const seen = new Set();
            for (let i = 0; i < 6; i++) {
              const e = near(at.x, at.z, 6, false)
                .filter((q) => !seen.has(q))
                .sort((a, b) => dist(a.pos, at) - dist(b.pos, at))[0];
              if (!e) break;
              seen.add(e);
              const from = at;
              at = { x: e.pos.x, z: e.pos.z };
              later(0.05 * i, () => {
                bolt(from, e.pos);
                strike(e, 16, yawTo(from, e.pos), { kb: 2, stun: 0.3, sk: 1.2 });
              });
            }
          },
        });
      }
      return {
        clip: 'vault',
        dur: 0.72 * s,
        at: [0.08 * s, 0.5 * s],
        bufT: 0.3,
        arm: (t) => (t < 0.46 * s ? [0, -0.9] : [0, 0]),
        hop: (t) => hump(t, 0.08 * s, 0.5 * s, 1.7),
        k: 36,
        mv: 0.2,
        fn(i) {
          if (!i) {
            sfx.dash();
            P.inv = Math.max(P.inv, 0.42 * s);
            return;
          }
          shake(0.25);
          line(4.4, 1.4, 18, { heavy: 1, kb: 4 });
          const T = foes()
            .filter((e) => dist(e.pos, P.pos) < 10)
            .sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))
            .slice(0, 3);
          if (!T.length) thunder(ahead(3.5), 26, { sk: 1.6 });
          T.forEach((e, j) =>
            later(0.09 * j, () => thunder({ x: e.pos.x, z: e.pos.z }, 26, { sk: 1.6, stun: 0.4 })),
          );
        },
      };
    },
  },
  {
    id: 'magma',
    name: 'Hot Mess',
    kind: 'Magma maul',
    floor: 2,
    grades: { str: 'A', vig: 'D' },
    status: ['burn', 28],
    color: 0xff7a1e,
    cost: { light: 17, heavy: 34 },
    icons: ['slam', 'flame'],
    moves: [
      'Crash Out: Slow, heavy blows that leave burning ground behind',
      'Eruption: Three blasts of lava rolling forward',
      'Meltdown: Third blow is a leap that splashes lava all round',
      'Rolling Heat: Strike right after a roll to rush in first',
    ],
    light() {
      const s = spd(),
        lava = (p, r, life) => pool(p, r, life, 5, [0xff7a1e, 0xffd35a]),
        ash = (p, n) =>
          puff(n, p.x, 0.5, p.z, 0xff9a3a, { spd: 7, up: 5, size: 0.9, life: 0.45, power: 0.8 });
      if (rolled()) {
        firstHit();
        return sw(s, {
          clip: 'dash',
          d: 0.64,
          at: 0.26,
          cn: 0.44,
          poise: 1,
          k: 26,
          mv: 0.15,
          p0: [0.1, -2.4],
          p1: [0, 0.6],
          ln: 11,
          lb: 0.2,
          lt: 0,
          go() {
            const p = ahead(1.9);
            ash(p, 12);
            slam(p, 2.4, 28, { stun: 0.4, hs: 0.07, sh: 0.2 });
            lava(p, 1.6, 2.5);
          },
        });
      }
      const c = lite(3);
      if (c === 0)
        return sw(s, {
          clip: 'bonk',
          d: 0.62,
          at: 0.3,
          cn: 0.44,
          poise: 1,
          k: 24,
          mv: 0.2,
          p0: [0.1, -2.4],
          p1: [0, 0.6],
          ln: 6,
          lb: 0.12,
          lt: 0.06,
          go() {
            const p = ahead(2.2);
            ash(p, 12);
            slam(p, 2.4, 28, { stun: 0.4, hs: 0.07, sh: 0.2 });
            lava(p, 1.6, 2.5);
          },
        });
      if (c === 1)
        return sw(s, {
          clip: 'sweep',
          d: 0.56,
          at: 0.26,
          cn: 0.4,
          poise: 1,
          k: 26,
          mv: 0.25,
          p0: SW.h[0],
          p1: SW.h[1],
          tw: [0.9, -0.9],
          ln: 5,
          r: 4,
          a: 2.7,
          n: 24,
          flip: -1,
          kb: 11,
          stun: 0.3,
          hs: 0.06,
          sh: 0.2,
          snd: sfx.swing,
          fx() {
            for (let i = -2; i < 3; i++)
              ash(
                {
                  x: P.pos.x + Math.sin(P.yaw + i * 0.5) * 3,
                  z: P.pos.z + Math.cos(P.yaw + i * 0.5) * 3,
                },
                3,
              );
          },
        });
      return {
        clip: 'leap',
        dur: 0.86 * s,
        at: [0.5 * s],
        cancel: 0.64 * s,
        bufT: 0.4,
        poise: 1,
        k: 24,
        mv: 0.2,
        arm: (t) => (t < 0.5 * s ? [0, -2.4] : [0, 0.7]),
        crouch: (t) => (t < 0.12 * s ? 0.8 : t < 0.5 * s ? 1 : t < 0.68 * s ? 0.74 : 1),
        hop: (t) => hump(t, 0.12 * s, 0.5 * s, 2.3),
        lunge: (t) => (t > 0.12 * s && t < 0.5 * s ? 8 : 0),
        fn() {
          const p = ahead(1.6);
          sfx.boom(1);
          ash(p, 26);
          const o = { stun: 0.8, hs: 0.1, sh: 0.3, kb: 10, sk: 1.5, wave: 0xcdb58a };
          slam(p, 3.2, 38, o);
          for (let i = 0; i < 5; i++) {
            const a = P.yaw + (i * TAU) / 5,
              q = V(p.x + Math.sin(a) * 2.6, 0, p.z + Math.cos(a) * 2.6);
            later(0.05 + i * 0.03, () => {
              ash(q, 6);
              pool(q, 1.2, 3, 5, [0xff7a1e, 0xffd35a], { fx: 'none' });
            });
          }
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        clip: 'triple',
        dur: 1.15 * s,
        at: [0.55, 0.7, 0.85].map((t) => t * s),
        poise: 1,
        arm: (t) => (t < 0.52 * s ? [0.1, -2.4] : [0, 0.6]),
        crouch: 0.9,
        lunge: (t) => (t > 0.5 * s && t < 0.9 * s ? 5 : 0),
        k: 20,
        mv: 0.1,
        fn(i) {
          const p = ahead(2.4 + i * 2.7);
          puff(18, p.x, 0.5, p.z, 0xff7a1e, { spd: 6, up: 9, size: 1.1, life: 0.5, power: 0.9 });
          sparks(14, p.x, 0.5, p.z, 0xffd35a, { spd: 12 });
          slam(p, 2.3 + i * 0.35, 32, {
            ring: 0,
            stun: 0.5,
            hs: 0.04 + 0.03 * i,
            sh: 0.1 + 0.1 * i,
            sk: 1.2,
          });
          pool(p, 1.7, 3.5, 5, [0xff7a1e, 0xffd35a]);
          if (i === 2) sfx.boom(1);
        },
      };
    },
  },
  {
    id: 'rotfish',
    name: 'Past Its Prime',
    kind: 'Rotten swordfish',
    floor: 1,
    grades: { str: 'B', arc: 'C' },
    status: ['disease', 24],
    color: 0xb8c25a,
    cost: { light: 11, heavy: 28 },
    icons: ['slash', 'wave'],
    moves: [
      'Smells Off: Wide wet slaps that build rot; the third sprays bits of fish in a fan',
      'Left Out Overnight: Slam it down; a cloud of stink spreads, slowing and rotting everyone inside',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: 0.48 * s,
        at: [0.19 * s],
        cancel: 0.34 * s,
        poise: 1,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.17 ? 0 : 1],
        k: 26,
        mv: 0.4,
        lunge: (t) => (t < 0.24 ? 4 : 0),
        fn() {
          sfx.slap();
          arc(4, 2.4, c === 2 ? 24 : 18, { flip: c % 2 ? 1 : -1, kb: 4, life: 0.28 });
          if (c === 2)
            for (const o of [-0.4, -0.2, 0, 0.2, 0.4])
              missile(P.yaw + o, { v: 22, life: 0.45, n: 6, size: 0.14, so: { sk: 0.5 } });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.9 * s,
        at: [0.46 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.42 ? 0 : 1],
        k: 20,
        mv: 0.15,
        fn() {
          const p = ahead(2.4);
          sfx.slap();
          puff(26, p.x, 0.6, p.z, W.color, { spd: 6, up: 2, size: 1.2, life: 0.7, power: 0.5 });
          slam(p, 2.6, 34, { sk: 1.6, stun: 0.5 });
          pool(p, 3.2, 4.5, 4, [0xb8c25a, 0x7a8a3a], { slow: 0.6, sk: 0.9, fx: 'cloud' });
        },
      };
    },
  },
  {
    id: 'icicles',
    name: 'Cold Shoulder',
    kind: 'Twin ice talons',
    floor: 1,
    grades: { dex: 'B', arc: 'B' },
    status: ['frost', 13],
    color: 0x9fe4ff,
    cost: { light: 7, heavy: 26 },
    icons: ['knife', 'star'],
    moves: [
      'Left on Ice: Four quick rakes that build frostbite',
      'Freeze Out: A ring of ice bursts out of the ground and throws shards at everyone',
    ],
    light() {
      const c = step(4),
        s = spd();
      return {
        dur: (c === 3 ? 0.32 : 0.2) * s,
        at: [0.06 * s],
        cancel: 0.13 * s,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.05 ? 0 : 1],
        armB: c % 2 ? () => [1, 0.1] : () => [-0.9, 0.1],
        k: 46,
        mv: 0.55,
        lunge: (t) => (t < 0.1 ? 6 : 0),
        fn() {
          sfx.cut();
          arc(c === 3 ? 3 : 2.6, c === 3 ? 2.4 : 1.7, c === 3 ? 15 : 9, {
            flip: c % 2 ? 1 : -1,
            tilt: c % 2 ? 0.25 : -0.25,
            kb: c === 3 ? 5 : 1,
            sk: c === 3 ? 1.6 : 1,
            life: 0.2,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.66 * s,
        at: [0.26 * s],
        poise: 1,
        arm: (t) => SW.s[t < 0.24 ? 0 : 1],
        armB: (t) => [t < 0.24 ? -1.4 : 1.2, 0],
        crouch: (t) => (t < 0.24 ? 0.8 : 1),
        k: 26,
        mv: 0.2,
        fn() {
          sfx.pick();
          hitstop(0.04);
          for (let i = 0; i < 12; i++) {
            const a = P.yaw + (i * TAU) / 12;
            cutFx(
              P.pos.x + Math.sin(a) * 2.2,
              0.8,
              P.pos.z + Math.cos(a) * 2.2,
              2,
              W.color,
              a,
              -0.9,
              0.45,
              0.01 * i,
            );
            if (i % 2 === 0) {
              const mesh = shotMesh('icebolt', 0.8);
              missile(a, { v: 24, life: 0.42, n: 9, size: 0.16, mesh, so: { sk: 0.8 } });
            }
          }
          spawnFrostFreeze(scene, onFloor(P.pos), 0.6);
          const o = { sk: 2.2, kb: 7, stun: 0.3, wave: W.color };
          slam({ x: P.pos.x, z: P.pos.z }, 3.6, 22, o);
        },
      };
    },
  },
  {
    id: 'grimoire',
    name: 'Cursed Comment Section',
    kind: 'Cursed book',
    ranged: 1,
    floor: 2,
    grades: { arc: 'A' },
    status: ['curse', 11],
    color: 0xb06cff,
    cost: { light: 9, heavy: 30 },
    icons: ['star', 'moon'],
    moves: [
      'Reply All: Two loose pages that hunt down whoever is nearest and build curse',
      'Read the Room: An eye opens where you aim; it pulls foes in, then shuts',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.36 * s,
        at: [0.1 * s],
        cancel: 0.26 * s,
        arm: () => [0, 0.05],
        k: 30,
        mv: 0.7,
        fn() {
          sfx.page?.();
          for (const o of [-0.3, 0.3]) {
            const mesh = shotMesh('orb', 0.75);
            missile(P.yaw + o, {
              v: 19,
              life: 0.95,
              n: 13,
              size: 0.2,
              mesh,
              home: 9,
              so: { kb: 2 },
            });
          }
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.7 * s,
        at: [0.26 * s],
        arm: (t) => [0, t < 0.24 ? -1.7 : 0.2],
        k: 24,
        mv: 0.2,
        fn() {
          const p = ahead(clamp(dist(P.pos, aim), 2, 10)),
            w = W,
            R = 4;
          sfx.horn();
          spawnVoidPortal(scene, onFloor(p), R, 1.55);
          let t = 0;
          L.haz.push({
            end() {},
            u(dt) {
              t += dt;
              for (let i = 0; i < 2; i++) {
                const a = -t * 7 + i * Math.PI,
                  r = R * (1 - t / 1.7) + 0.4;
                puff(1, p.x + Math.sin(a) * r, 0.5, p.z + Math.cos(a) * r, i ? 0x4a2478 : w.color, {
                  size: 0.7,
                  life: 0.35,
                  spd: 0.3,
                });
              }
              for (const e of near(p.x, p.z, R, false)) {
                slowE(e, 'eye', 0.45, 0.2);
                if (e.boss) continue;
                const y = yawTo(e.pos, p);
                e.kn.x += Math.sin(y) * 22 * dt;
                e.kn.z += Math.cos(y) * 22 * dt;
              }
              if (t < 1.4) return false;
              const k = W;
              setW(w);
              puff(30, p.x, 1, p.z, w.color, { spd: 7, up: 4, size: 1, life: 0.5, power: 0.7 });
              slam(p, R * 0.8, 40, { sk: 4, stun: 0.6, kb: 3, wave: w.color });
              setW(k);
              return true;
            },
          });
        },
      };
    },
  },
];

export { WEAPONS_ELEMENTAL };
