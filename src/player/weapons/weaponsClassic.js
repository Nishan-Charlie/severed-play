// Lil Stabbies to Big Back Ballista: daggers, katana, reaper, hammer, halberd, war fan, whip, moonblade, staff, crossbow.
import { V, TAU, rnd, clamp, dist, yawTo, scene } from '../../core/core.js';
import { SW } from '../../animation/models.js';
import { puff, sparks, cutFx, ringFx, sfx } from '../../effects/fx.js';
import { P, shake, hitstop, aim } from '../../core/state.js';
import { burst, shoot, foes, thrown } from '../../combat/combat.js';
import { mow, props, breakProp } from '../../world/world.js';
import { num } from '../../ui/ui.js';
import { solid as SOL } from '../../world/world.js';
import {
  spd,
  rolled,
  firstHit,
  line,
  lite,
  sw,
  arc,
  ender,
  endCombo,
  blinkTo,
  W,
  ez,
  hump,
  step,
  slam,
  ahead,
  kf,
  strike,
  gust,
  cyclone,
  missile,
  onFloor,
} from './weaponMoves.js';
import { spawnStoneSpikeLine, shotMesh } from '../../animation/projectiles.js';

const WEAPONS_CLASSIC = [
  {
    id: 'daggers',
    name: 'Lil Stabbies',
    kind: 'Twin daggers',
    grades: { dex: 'A', arc: 'C' },
    status: ['bleed', 17],
    color: 0xff8a94,
    cost: { light: 7, heavy: 22 },
    icons: ['knife', 'fan'],
    moves: [
      'Stab Spam: Four very quick stabs',
      'Drip Flurry: A forward flurry of five cuts',
      'Cross Cut: Fourth stab is a stagger X-slash',
      'Shadow Step: Light, light, then heavy: blink behind a foe and backstab',
      'Slide Stab: Stab right after a roll for a long double lunge',
    ],
    light() {
      const s = spd();
      if (rolled()) {
        firstHit();
        return {
          clip: 'dash',
          dur: 0.4 * s,
          at: [0.07 * s, 0.15 * s],
          cancel: 0.28 * s,
          bufT: 0.38,
          thru: 1,
          k: 50,
          mv: 0.1,
          arm: (t) => SW.t[t < 0.07 * s ? 0 : 1],
          armB: () => [0.6, 0.1],
          twist: (t) => (t < 0.07 * s ? 0.6 : -0.5),
          lean: 0.55,
          crouch: (t) => (t < 0.07 * s ? 0.86 : 1),
          lunge: (t) => (t < 0.2 * s ? 17 : 0),
          fn(i) {
            sfx.cut();
            if (!i) sfx.dash();
            puff(4, P.pos.x, 0.3, P.pos.z, 0xcdb58a, { spd: 3, size: 0.5 });
            line(4.8, 1, 8, {
              kb: i ? 5 : 3,
              stun: i ? 0.2 : 0,
              hs: i ? 0.05 : 0.02,
              sh: i ? 0.2 : 0,
            });
          },
        };
      }
      const c = lite(4),
        o = c % 2;
      if (c < 3)
        return sw(s, {
          clip: o ? 'slash2' : 'slash1',
          d: 0.18,
          at: 0.05,
          cn: 0.11,
          p0: SW[o ? 'b' : 'h'][0],
          p1: SW[o ? 'b' : 'h'][1],
          armB: o ? () => [1, 0.1] : () => [-0.9, 0.1],
          tw: o ? [-0.5, 0.4] : [0.5, -0.4],
          ln: 7,
          lb: 0.05,
          lt: 0.07,
          k: 46,
          mv: 0.55,
          l0: 0.1,
          r: 2.4,
          a: 1.7,
          n: 8,
          flip: o ? 1 : -1,
          tilt: o ? 0.2 : -0.2,
          kb: 2,
          snd: sfx.cut,
        });
      return {
        clip: 'cross',
        dur: 0.34 * s,
        at: [0.08 * s, 0.15 * s],
        cancel: 0.22 * s,
        bufT: 0.36,
        k: 50,
        mv: 0.45,
        arm: (t) => (t < 0.08 * s ? [1.8, -0.1] : [-1.5, 0.2]),
        armB: (t) => (t < 0.15 * s ? [-1.7, 0] : [1.5, 0.2]),
        twist: (t) => (t < 0.08 * s ? 0.7 : -0.6),
        lean: (t) => (t < 0.08 * s ? -0.1 : 0.4),
        crouch: (t) => (t < 0.08 * s ? 0.9 : 1),
        lunge: (t) => (t < 0.2 * s ? 8 : 0),
        fn(i) {
          sfx.cut();
          if (i) sfx.parry(0.3);
          arc(2.9, 2.4, 7, {
            flip: i ? 1 : -1,
            tilt: i ? 0.7 : -0.7,
            y: 1.2,
            kb: i ? 7 : 3,
            stun: i ? 0.35 : 0,
            heavy: i,
            hs: i ? 0.06 : 0,
            sh: i ? 0.2 : 0,
            life: 0.2,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        const T = foes()
          .filter((e) => dist(e.pos, P.pos) < 9)
          .sort((a, b) => dist(a.pos, aim) - dist(b.pos, aim))[0];
        return {
          clip: 'shadow',
          dur: 0.64 * s,
          at: [0.12 * s, 0.22 * s, 0.32 * s, 0.44 * s],
          bufT: 0.3,
          thru: 1,
          k: 50,
          mv: 0,
          arm: (t) => (t < 0.12 * s ? [1.6, -0.4] : SW.t[t < 0.34 * s ? 0 : 1]),
          armB: (t) => (t < 0.12 * s ? [-1.5, -0.4] : [0.6, 0.1]),
          twist: (t) => (t < 0.12 * s ? 0.9 : -0.4),
          lean: (t) => (t < 0.12 * s ? -0.2 : 0.5),
          crouch: (t) => (t < 0.12 * s ? 0.72 : 1),
          fn(i) {
            if (!i) {
              sfx.dash();
              P.inv = Math.max(P.inv, 0.4 * s);
              const a = { x: P.pos.x, z: P.pos.z };
              let nx, nz;
              if (T && !T.dead) {
                const y = yawTo(P.pos, T.pos),
                  d = T.r + 0.95;
                nx = T.pos.x + Math.sin(y) * d;
                nz = T.pos.z + Math.cos(y) * d;
              } else {
                nx = P.pos.x + Math.sin(P.yaw) * 4.5;
                nz = P.pos.z + Math.cos(P.yaw) * 4.5;
              }
              if (!SOL(nx, nz)) {
                blinkTo(nx, nz);
                if (T && !T.dead) P.yaw = yawTo(P.pos, T.pos);
              }
              cutFx(
                (a.x + P.pos.x) / 2,
                1.05,
                (a.z + P.pos.z) / 2,
                dist(a, P.pos) + 0.4,
                W.color,
                yawTo(a, P.pos),
                0,
                0.3,
              );
              puff(14, a.x, 0.8, a.z, 0x2a1a3a, { spd: 3, up: 2, size: 0.9 });
              puff(14, P.pos.x, 0.8, P.pos.z, W.color, { spd: 3, up: 2, size: 0.8 });
              ringFx(P.pos.x, P.pos.z, 2, W.color, 0.3);
            } else if (i < 3) {
              sfx.cut();
              sparks(
                5,
                P.pos.x + Math.sin(P.yaw) * 1.5,
                1.1,
                P.pos.z + Math.cos(P.yaw) * 1.5,
                W.color,
                { dir: P.yaw, cone: 0.6 },
              );
              line(2.8, 1.5, 9, { kb: 0, hs: 0.03 });
            } else {
              sfx.cut();
              sfx.parry(0.5);
              shake(0.3);
              if (T && !T.dead) num(T.pos.x, 3, T.pos.z, 'Backstab', '#ff8a94', 26);
              line(3, 1.6, 18, { heavy: 1, big: 1, kb: 8, stun: 0.5, hs: 0.09, sh: 0.3, sk: 2.2 });
            }
          },
        };
      }
      return {
        clip: 'flurry',
        dur: 0.56 * s,
        at: [0.08, 0.16, 0.24, 0.32, 0.42].map((t) => t * s),
        arm: (t) => SW[((t * 12) | 0) % 2 ? 'b' : 'h'][1],
        armB: (t) => [((t * 12) | 0) % 2 ? 1 : -0.8, 0.1],
        twist: (t) => (((t * 12) | 0) % 2 ? -0.6 : 0.6),
        lean: 0.35,
        k: 50,
        mv: 0.2,
        lunge: (t) => (t < 0.44 ? 8 : 0),
        fn(i) {
          sfx.cut();
          if (i === 4) sfx.parry(0.3);
          arc(2.6, 2.2, 9, {
            flip: i % 2 ? 1 : -1,
            tilt: i % 2 ? 0.3 : -0.3,
            kb: i === 4 ? 7 : 1,
            stun: i === 4 ? 0.3 : 0,
            hs: i === 4 ? 0.05 : 0,
            sh: i === 4 ? 0.2 : 0,
            life: 0.16,
          });
        },
      };
    },
  },
  {
    id: 'katana',
    name: 'Plot Armor',
    kind: 'Long katana',
    grades: { dex: 'B', str: 'D', arc: 'C' },
    status: ['bleed', 22],
    color: 0xff5a68,
    cost: { light: 12, heavy: 28 },
    icons: ['slash', 'sheath'],
    moves: [
      'Main Character Slice: Long, clean cuts',
      'Anime Dash Cut: A drawn cut that crosses the whole field',
      'Credits Roll: Fourth cut spins you all the way round',
      'Main Character Moment: Light, light, then heavy: a rising cut that launches foes, then a plunging slash',
      'Speedrun Slice: Cut right after a roll for a lunging slash',
    ],
    light() {
      const s = spd(),
        B = () => [0.5, 0.9];
      if (rolled()) {
        firstHit();
        return sw(s, {
          clip: 'dash',
          d: 0.42,
          at: 0.12,
          cn: 0.3,
          p0: [2.3, -0.1],
          p1: [-1.7, 0.1],
          armB: B,
          tw: [0.9, -0.7],
          l0: -0.25,
          l1: 0.6,
          c0: 0.84,
          k: 44,
          mv: 0.1,
          ln: 16,
          lb: 0.1,
          lt: 0.14,
          r: 4.8,
          a: 1.6,
          n: 14,
          flip: -1,
          kb: 6,
          hs: 0.05,
          sh: 0.2,
          life: 0.3,
          snd() {
            sfx.dash();
            sfx.cut();
          },
          fx() {
            puff(6, P.pos.x, 0.3, P.pos.z, 0xcdb58a, { spd: 3, size: 0.6 });
          },
        });
      }
      const c = lite(4);
      if (c < 3)
        return sw(
          s,
          c < 2
            ? {
                clip: c ? 'light2' : 'light1',
                d: 0.3,
                at: 0.1,
                cn: 0.2,
                p0: SW[c ? 'b' : 'h'][0],
                p1: SW[c ? 'b' : 'h'][1],
                armB: B,
                tw: c ? [-0.6, 0.5] : [0.6, -0.5],
                ln: 6,
                r: 3.7,
                a: 2,
                n: 13,
                flip: c ? 1 : -1,
                snd: sfx.cut,
              }
            : {
                clip: 'light3',
                d: 0.34,
                at: 0.13,
                cn: 0.24,
                p0: SW.o[0],
                p1: SW.o[1],
                armB: B,
                tw: [0.1, -0.2],
                l0: -0.3,
                l1: 0.5,
                ln: 7,
                r: 3.9,
                a: 2.1,
                n: 14,
                flip: -1,
                tilt: -0.6,
                y: 1.4,
                kb: 3,
                hs: 0.03,
                snd() {
                  sfx.swing();
                  sfx.cut();
                },
              },
        );
      return {
        clip: 'spin',
        dur: 0.52 * s,
        at: [0.18 * s],
        cancel: 0.36 * s,
        bufT: 0.36,
        poise: 1,
        k: 44,
        mv: 0.25,
        arm: (t) => (t < 0.08 * s ? [2.4, 0] : t < 0.18 * s ? [2.4, -0.4] : [-2.4, 0]),
        armB: B,
        twist: (t) =>
          t < 0.06 * s ? 0.8 * ez(t, 0, 0.06 * s) : 0.8 - (0.8 + TAU) * ez(t, 0.06 * s, 0.34 * s),
        lean: (t) => (t < 0.18 * s ? -0.2 : 0.3),
        crouch: (t) => (t < 0.18 * s ? 0.88 : 1),
        lunge: (t) => (t > 0.1 * s && t < 0.26 * s ? 7 : 0),
        fn() {
          sfx.swing();
          sfx.parry(0.35);
          arc(3.9, 6.28, 26, {
            kb: 10,
            stun: 0.35,
            heavy: 1,
            hs: 0.07,
            sh: 0.3,
            life: 0.3,
            tilt: 0.12,
          });
          ringFx(P.pos.x, P.pos.z, 3.6, W.color, 0.3);
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'launch',
          dur: 0.8 * s,
          at: [0.3 * s, 0.48 * s],
          bufT: 0.3,
          poise: 1,
          k: 40,
          mv: 0.1,
          arm: (t) => (t < 0.3 * s ? [0.7, 1] : t < 0.48 * s ? [0, -2.1] : [0, 0.6]),
          armB: () => [0.5, 0.9],
          twist: (t) => (t < 0.3 * s ? 0.9 : -0.5),
          lean: (t) => (t < 0.3 * s ? -0.25 : t < 0.48 * s ? -0.4 : 0.5),
          crouch: (t) => (t < 0.3 * s ? 0.78 : 1),
          hop: (t) => hump(t, 0.24 * s, 0.74 * s, 1.9),
          lunge: (t) => (t > 0.22 * s && t < 0.36 * s ? 12 : 0),
          fn(i) {
            if (!i) {
              sfx.dash();
              sfx.cut();
              puff(8, P.pos.x, 0.4, P.pos.z, 0xcdb58a, { spd: 3, up: 3, size: 0.6 });
              arc(3.9, 2.5, 18, {
                flip: 1,
                tilt: 1.35,
                y: 1.2,
                kb: 1,
                stun: 1.3,
                heavy: 1,
                hs: 0.07,
                sh: 0.3,
                up: 2.4,
                life: 0.3,
              });
            } else {
              sfx.swing();
              sfx.parry(0.5);
              arc(4, 2.4, 12, {
                flip: -1,
                tilt: 1.35,
                y: 2.2,
                kb: 6,
                heavy: 1,
                hs: 0.08,
                sh: 0.35,
                life: 0.3,
              });
            }
          },
        };
      }
      return {
        clip: 'line',
        dur: 0.72 * s,
        at: [0.4 * s],
        thru: 1,
        bufT: 0.3,
        arm: (t) => (t < 0.38 * s ? [-1.5, 0.6] : SW.h[1]),
        armB: (t) => (t < 0.38 * s ? [0.5, 0.9] : [-0.2, 1]),
        k: 34,
        mv: 0.1,
        crouch: (t) => (t < 0.38 * s ? 0.86 : 1),
        lean: (t) => (t < 0.38 * s ? -0.3 : 0.6),
        twist: (t) =>
          t < 0.38 * s ? 0.9 * ez(t, 0, 0.3 * s) : 0.9 - 1.8 * ez(t, 0.4 * s, 0.5 * s),
        lunge: (t) => (t > 0.4 * s && t < 0.52 * s ? 22 : 0),
        fn() {
          sfx.dash();
          sfx.parry(0.4);
          shake(0.3);
          hitstop(0.04);
          line(9.5, 2, 46, { sk: 2.2, heavy: 1, kb: 4, sh: 0.1 });
        },
      };
    },
  },
  {
    id: 'scythe',
    name: 'Ratio Reaper',
    kind: 'Reaper',
    grades: { str: 'C', arc: 'A' },
    status: ['curse', 24],
    color: 0xc48aff,
    cost: { light: 15, heavy: 32 },
    icons: ['wave', 'recall'],
    moves: [
      'Get Ratioed: Huge arcs that drag enemies inward',
      'Triple Ratio: Three full turns',
      'Main Character Reap: Third cut hooks foes off their feet and spins through them',
      'Farmed: Light, light, then heavy: one long pull, then the blade comes down on the pile',
      'Low Blow: Cut right after a roll to slide in under everything',
    ],
    light() {
      const s = spd();
      if (rolled()) {
        firstHit();
        return sw(s, {
          clip: 'dash',
          d: 0.46,
          at: 0.14,
          cn: 0.32,
          poise: 1,
          k: 34,
          mv: 0.1,
          p0: SW.h[0],
          p1: SW.h[1],
          tw: [0.9, -0.8],
          l1: 0.6,
          c0: 0.76,
          ln: 14,
          lb: 0.12,
          lt: 0.08,
          r: 4.6,
          a: 2.9,
          n: 19,
          flip: -1,
          y: 0.5,
          kb: -5,
          stun: 0.25,
          hs: 0.04,
          sh: 0.15,
          life: 0.3,
          snd() {
            sfx.dash();
            sfx.swing();
          },
          fx() {
            puff(8, P.pos.x, 0.2, P.pos.z, 0xcdb58a, { spd: 4, size: 0.7 });
          },
        });
      }
      const c = lite(3);
      if (c < 2)
        return {
          clip: c ? 'reap2' : 'reap1',
          dur: 0.54 * s,
          at: [0.22 * s],
          cancel: 0.4 * s,
          bufT: 0.36,
          poise: 1,
          arm: (t) => SW[c ? 'b' : 'h'][t < 0.2 ? 0 : 1],
          k: 20,
          mv: 0.35,
          lunge: (t) => (t < 0.3 ? 4 : 0),
          fn() {
            sfx.swing();
            arc(4.5, 2.9, 23, { flip: c ? 1 : -1, kb: -7, life: 0.3 });
          },
        };
      return {
        clip: 'uproot',
        dur: 0.6 * s,
        at: [0.24 * s, 0.4 * s],
        cancel: 0.48 * s,
        bufT: 0.36,
        poise: 1,
        arm: (t) => (t < 0.24 * s ? [0.7, 1] : [0, -2]),
        twist: (t) => (t < 0.24 * s ? 0.8 : 0.8 - TAU * ez(t, 0.26 * s, 0.48 * s)),
        crouch: (t) => (t < 0.22 * s ? 0.76 : 1),
        k: 34,
        mv: 0.2,
        lunge: (t) => (t > 0.14 * s && t < 0.28 * s ? 7 : 0),
        fn(i) {
          sfx.swing();
          if (!i)
            arc(4.4, 2.2, 16, {
              flip: 1,
              tilt: 1.3,
              kb: -3,
              up: 1.8,
              stun: 0.8,
              heavy: 1,
              hs: 0.06,
              sh: 0.25,
              life: 0.3,
            });
          else arc(4.3, 6.28, 14, { y: 1.6, kb: 8, hs: 0.03, life: 0.28 });
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'harvest',
          dur: 1.05 * s,
          at: [0.26 * s, 0.7 * s],
          bufT: 0.4,
          poise: 1,
          k: 26,
          mv: 0.05,
          arm: (t) =>
            t < 0.26 * s ? SW.b[0] : t < 0.4 * s ? SW.b[1] : t < 0.68 * s ? [0, -2.4] : [0, 0.6],
          lean: (t) => (t < 0.26 * s ? 0.2 : t < 0.68 * s ? -0.35 : 0.7),
          crouch: (t) => (t > 0.7 * s && t < 0.86 * s ? 0.72 : 1),
          hop: (t) => hump(t, 0.5 * s, 0.7 * s, 1),
          fn(i) {
            if (!i) {
              // the long pull: everyone in front ends up on the same spot
              sfx.swing();
              arc(6, 2.7, 14, { flip: 1, kb: -15, stun: 0.7, hs: 0.05, sh: 0.2, life: 0.36 });
            } else {
              const p = ahead(2.2);
              const o = { stun: 0.8, hs: 0.11, sh: 0.35, kb: 9, sk: 1.8, big: 1 };
              slam(p, 3.1, 44, { ...o, wave: W.color });
              cutFx(p.x, 1.2, p.z, 5, W.color, P.yaw, 1.4, 0.4);
            }
          },
        };
      }
      return {
        clip: 'triple',
        dur: 1.02 * s,
        at: [0.2, 0.48, 0.76].map((t) => t * s),
        poise: 1,
        arm: (t) => [Math.sin(t * 22) * 2.4, 0],
        k: 30,
        mv: 0.6,
        fn(i) {
          sfx.swing();
          arc(4.5, 6.28, 19, { kb: i === 2 ? 14 : -4, life: 0.28 });
        },
      };
    },
  },
  {
    id: 'hammer',
    name: 'Bonk Certified',
    kind: 'Colossal hammer',
    grades: { str: 'S' },
    status: null,
    color: 0xffd97a,
    cost: { light: 20, heavy: 36 },
    icons: ['slam', 'stomp'],
    moves: [
      'Certified Bonk: A slow blow that stuns',
      'Bonk Bonk Bonk: Three shocks rolling forward',
      'Bonk Leap: Third bonk is a high leaping slam',
      'Bonk Quake: Light, light, then heavy: two leaping slams and a quake',
      'Rolling Bonk: Bonk right after a roll to rush in first',
    ],
    light() {
      const s = spd();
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
          tw: [0.5, -0.3],
          l0: -0.3,
          l1: 0.7,
          c0: 0.88,
          ln: 11,
          lb: 0.2,
          lt: 0,
          go() {
            slam(ahead(1.9), 2.5, 34, { stun: 0.5, hs: 0.07, sh: 0.2, wave: 0xcdb58a });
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
          tw: [0.5, -0.4],
          l0: -0.4,
          l1: 0.7,
          c0: 0.88,
          ln: 6,
          lb: 0.12,
          lt: 0.06,
          go() {
            slam(ahead(2.2), 2.6, 36, { stun: 0.6, hs: 0.07, sh: 0.22, wave: 0xcdb58a });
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
          l0: -0.1,
          l1: 0.3,
          c0: 0.9,
          ln: 5,
          r: 4,
          a: 2.7,
          n: 28,
          flip: -1,
          kb: 13,
          stun: 0.45,
          hs: 0.06,
          sh: 0.22,
          life: 0.32,
          snd() {
            sfx.swing();
            sfx.slap();
          },
          fx() {
            const p = ahead(2.4);
            puff(8, p.x, 0.3, p.z, 0xcdb58a, { spd: 4, up: 2, size: 0.8, power: 0.4 });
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
        arm: (t) => (t < 0.12 * s ? [0.1, -1.2] : t < 0.5 * s ? [0, -2.4] : [0, 0.7]),
        twist: (t) => (t < 0.5 * s ? 0.6 * ez(t, 0, 0.4 * s) : -0.4),
        lean: (t) => (t < 0.12 * s ? -0.2 : t < 0.5 * s ? -0.4 : 0.8),
        crouch: (t) => (t < 0.12 * s ? 0.8 : t < 0.5 * s ? 1 : t < 0.68 * s ? 0.74 : 1),
        hop: (t) => hump(t, 0.12 * s, 0.5 * s, 2.5),
        lunge: (t) => (t > 0.12 * s && t < 0.5 * s ? 8 : 0),
        fn() {
          sfx.slam();
          const p = ahead(1.6);
          slam(p, 3.4, 46, { stun: 1, hs: 0.1, sh: 0.3, kb: 11, wave: 0xcdb58a });
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'quake',
          dur: 1.3 * s,
          at: [0.46 * s, 0.98 * s],
          bufT: 0.4,
          poise: 1,
          k: 22,
          mv: 0.1,
          arm: (t) =>
            kf(t / s, [
              [0, 0.1, -1.6],
              [0.12, 0.1, -2.4],
              [0.46, 0.1, -2.4],
              [0.52, 0, 0.6],
              [0.6, 0, 0.5],
              [0.7, 0, -2.4],
              [0.98, 0, -2.4],
              [1.04, 0, 0.7],
              [1.3, 0, 0.7],
            ]),
          twist: (t) =>
            t < 0.46 * s
              ? 0.6 * ez(t, 0, 0.35 * s)
              : t < 0.6 * s
                ? -0.4
                : t < 0.98 * s
                  ? 0.7 * ez(t, 0.6 * s, 0.9 * s)
                  : -0.5,
          lean: (t) => (t < 0.46 * s ? -0.35 : t < 0.6 * s ? 0.5 : t < 0.98 * s ? -0.4 : 0.8),
          crouch: (t) =>
            t < 0.1 * s
              ? 0.85
              : t < 0.46 * s
                ? 1
                : t < 0.58 * s
                  ? 0.72
                  : t < 0.98 * s
                    ? 1
                    : t < 1.14 * s
                      ? 0.7
                      : 1,
          hop: (t) => hump(t, 0.1 * s, 0.46 * s, 2.2) + hump(t, 0.58 * s, 0.98 * s, 2.8),
          lunge: (t) => (t > 0.1 * s && t < 0.46 * s ? 6 : t > 0.58 * s && t < 0.98 * s ? 7 : 0),
          fn(i) {
            if (!i) {
              slam(ahead(1.8), 2.7, 32, { stun: 0.7, hs: 0.07, sh: 0.25, kb: 9, wave: 0xcdb58a });
            } else {
              const x = P.pos.x,
                z = P.pos.z;
              slam(ahead(2.2), 4.4, 48, { stun: 1.3, hs: 0.12, sh: 0.45, kb: 14, wave: 0xcdb58a });
              sfx.boom(2);
              for (let k = 0; k < 10; k++) {
                const a = P.yaw + (k * TAU) / 10;
                cutFx(x + Math.sin(a) * 2.6, 0.2, z + Math.cos(a) * 2.6, 3.4, W.color, a, 0, 0.5);
              }
            }
          },
        };
      }
      return {
        clip: 'triple',
        dur: 1.15 * s,
        at: [0.55, 0.7, 0.85].map((t) => t * s),
        poise: 1,
        arm: (t) =>
          kf(t / s, [
            [0, 0.1, -2.4],
            [0.52, 0.1, -2.4],
            [0.58, 0, 0.6],
            [0.63, 0, -1.3],
            [0.7, 0, 0.6],
            [0.77, 0, -1.3],
            [0.85, 0, 0.6],
            [1.15, 0, 0.5],
          ]),
        lean: (t) => (t < 0.5 * s ? -0.4 : 0.5),
        crouch: (t) => (t < 0.5 * s ? 0.9 : 0.86),
        twist: (t) => (t < 0.5 * s ? 0.5 * ez(t, 0, 0.4 * s) : -0.3),
        hop: (t) =>
          hump(t, 0.4 * s, 0.55 * s, 0.5) +
          hump(t, 0.6 * s, 0.7 * s, 0.4) +
          hump(t, 0.75 * s, 0.85 * s, 0.4),
        lunge: (t) => (t > 0.5 * s && t < 0.9 * s ? 5 : 0),
        k: 20,
        mv: 0.1,
        fn(i) {
          // one run of stone teeth under the three rolling shocks
          if (!i) {
            const fwd = V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
            spawnStoneSpikeLine(scene, onFloor(P.pos), fwd, 5, 1.6, 1.1);
          }
          slam(ahead(2.4 + i * 2.7), 2.3 + i * 0.35, 38, {
            stun: 0.6,
            hs: 0.04 + 0.03 * i,
            sh: 0.1 + 0.12 * i,
            ring: 0,
          });
          if (i === 2) sfx.boom(1);
        },
      };
    },
  },
  {
    id: 'halberd',
    name: 'Cold Take',
    kind: 'Ice halberd',
    grades: { str: 'C', dex: 'C', arc: 'D' },
    status: ['frost', 24],
    color: 0xa8e4ff,
    cost: { light: 12, heavy: 26 },
    icons: ['pierce', 'dash'],
    moves: [
      'Frosty Pokes: Two long thrusts, then a sweep',
      'Freezer Burn Rush: A charging thrust through everything',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: (c === 2 ? 0.54 : 0.34) * s,
        at: [(c === 2 ? 0.22 : 0.12) * s],
        cancel: 0.25 * s,
        arm: (t) => (c === 2 ? SW.h[t < 0.2 ? 0 : 1] : t < 0.11 ? [0.6, 0.1] : [0, 0]),
        k: 32,
        mv: 0.35,
        lunge: (t) => (t < 0.16 ? 5 : 0),
        fn() {
          sfx.swing();
          c === 2 ? arc(4.4, 2.7, 26, { kb: 9 }) : line(5.8, 1.3, 20, { kb: 3 });
        },
      };
    },
    heavy() {
      return {
        dur: 0.6,
        at: [0.1, 0.46],
        thru: 1,
        arm: () => [0, 0],
        k: 40,
        mv: 0,
        lean: 0.4,
        lunge: (t) => (t > 0.1 && t < 0.42 ? 26 : 0),
        fn(i) {
          if (!i) {
            sfx.dash();
            P.inv = Math.max(P.inv, 0.2);
          }
        },
        step() {
          if (P.t < 0.1 || P.t > 0.44) return;
          puff(2, P.pos.x, 1, P.pos.z, W.color, { size: 0.6, life: 0.3 });
          mow(P.pos.x, P.pos.z, 1);
          for (const e of foes())
            if (!P.hits.has(e) && dist(e.pos, P.pos) < e.r + 1.4) {
              P.hits.add(e);
              strike(e, 38, P.yaw + rnd(-0.6, 0.6), { heavy: 1, kb: 10, sk: 1.8 });
            }
          for (const q of [...props]) if (!q.pillar && dist(q, P.pos) < 1.2) breakProp(q, P.dir);
        },
      };
    },
  },
  {
    id: 'fan',
    name: 'Big Fan Energy',
    kind: 'Peacock fan',
    wind: 1,
    grades: { dex: 'B', arc: 'C' },
    status: null,
    color: 0x5fe6cc,
    cost: { light: 8, heavy: 28 },
    icons: ['fan', 'wave'],
    moves: [
      'Hater Blower: Gusts that throw enemies back',
      'Vibe Tornado: A whirlwind that drags the crowd along',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: (c === 2 ? 0.46 : 0.3) * s,
        at: [(c === 2 ? 0.16 : 0.1) * s],
        cancel: 0.22 * s,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.09 ? 0 : 1],
        k: 34,
        mv: 0.55,
        lunge: (t) => (t < 0.1 ? 3 : 0),
        fn() {
          sfx.swing();
          c === 2 ? gust(5.6, 1.7, 15, 16) : gust(4.4, 1.15, 9, 10);
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.72 * s,
        at: [0.32 * s],
        arm: (t) => SW.s[t < 0.3 ? 0 : 1],
        k: 22,
        mv: 0.25,
        step() {
          if (P.t < 0.32 * s) {
            const a = P.t * 30;
            puff(
              1,
              P.pos.x + Math.sin(a) * 1.2,
              rnd(0.3, 1.8),
              P.pos.z + Math.cos(a) * 1.2,
              0xe8f6f0,
              { size: 0.45, life: 0.25 },
            );
          }
        },
        fn() {
          sfx.dash();
          cyclone(P.yaw);
        },
      };
    },
  },
  {
    id: 'whip',
    name: 'Rizz Lasso',
    kind: 'Snake whip',
    grades: { dex: 'C', arc: 'B' },
    status: ['poison', 26],
    color: 0xb6e04a,
    cost: { light: 9, heavy: 24 },
    icons: ['thread', 'recall'],
    moves: [
      'W Rizz Crack: The snake strikes at long range, building poison',
      'Rizz Them In: A full circle that pulls enemies in',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.34 * s,
        at: [0.13 * s],
        cancel: 0.24 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.12 ? 0 : 1],
        k: 30,
        mv: 0.6,
        fn() {
          sfx.cut();
          arc(6.3, 1.15, 14, { flip: c ? 1 : -1, kb: 2, life: 0.2 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.66 * s,
        at: [0.26 * s],
        arm: (t) => SW.s[t < 0.24 ? 0 : 1],
        k: 22,
        mv: 0.4,
        fn() {
          sfx.swing();
          arc(6.3, 6.28, 22, { kb: -12, sk: 1.6, life: 0.32 });
        },
      };
    },
  },
  {
    id: 'moonblade',
    name: 'Delulu Moonblade',
    kind: 'Magic great sword',
    grades: { str: 'D', arc: 'A' },
    status: ['frost', 10],
    color: 0x9fd0ff,
    cost: { light: 15, heavy: 32 },
    icons: ['moon', 'wave'],
    moves: [
      'Moonbeam Delusion: Every swing throws a wave of moonlight',
      'Full Delulu: A great wave that cuts through everything',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.5 * s,
        at: [0.2 * s],
        cancel: 0.36 * s,
        poise: 1,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.18 ? 0 : 1],
        k: 22,
        mv: 0.4,
        lunge: (t) => (t < 0.26 ? 4 : 0),
        fn() {
          sfx.swing();
          arc(3.6, 2.2, 20, { flip: c ? 1 : -1 });
          missile(P.yaw, {
            v: 20,
            life: 0.5,
            n: 13,
            r: 1.1,
            mesh: thrown('wave', 0.72),
            pierce: 1,
            so: { sk: 0.6 },
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.95 * s,
        at: [0.55 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.5 ? 0 : 1],
        k: 16,
        mv: 0.15,
        step() {
          if (P.t < 0.5 * s)
            puff(1, P.pos.x + rnd(-1, 1), rnd(0.3, 2), P.pos.z + rnd(-1, 1), W.color, {
              size: 0.5,
              life: 0.35,
            });
        },
        fn() {
          sfx.slam();
          shake(0.35);
          missile(P.yaw, {
            v: 23,
            life: 0.9,
            n: 62,
            r: 1.9,
            mesh: thrown('wave', 1.35),
            pierce: 1,
            so: { heavy: 1, big: 1, sk: 2.4, kb: 8 },
          });
        },
      };
    },
  },
  {
    id: 'staff',
    name: 'Touch Grass Staff',
    kind: 'Flytrap staff',
    ranged: 1,
    grades: { arc: 'A' },
    status: ['poison', 13],
    color: 0x9ccc3a,
    cost: { light: 9, heavy: 26 },
    icons: ['bolt', 'rib'],
    moves: [
      'Touch Grass: The flower spits three seeking thorns that build poison',
      'Grass Diff: A thicket erupts where you aim',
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
          sfx.shot();
          for (const o of [-0.22, 0, 0.22])
            missile(P.yaw + o, { v: 23, life: 0.7, n: 9, size: 0.17, home: 6 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.6 * s,
        at: [0.24 * s],
        arm: (t) => [0, t < 0.22 ? -1.7 : 0.2],
        k: 24,
        mv: 0.2,
        fn() {
          const d = clamp(dist(P.pos, aim), 2, 10),
            p = ahead(d);
          for (let i = 0; i < 14; i++) {
            const a = rnd(TAU),
              r = rnd(2.6);
            cutFx(
              p.x + Math.sin(a) * r,
              0.8,
              p.z + Math.cos(a) * r,
              2.2,
              W.color,
              rnd(TAU),
              -1.25,
              0.5,
              rnd(0.1),
            );
          }
          slam(p, 3, 42, { sk: 2.4, stun: 0.5 });
        },
      };
    },
  },
  {
    id: 'crossbow',
    name: 'Big Back Ballista',
    kind: 'Dragon crossbow',
    ranged: 1,
    grades: { str: 'C', dex: 'B' },
    status: ['burn', 16],
    color: 0xff9a3a,
    cost: { light: 10, heavy: 28 },
    icons: ['arrow', 'fan'],
    moves: [
      'Bussin Bolt: The dragon spits a burning bolt that goes through everyone in line',
      'Triple Bussin: Three exploding bolts',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.46 * s,
        at: [0.07 * s],
        cancel: 0.38 * s,
        arm: (t) => [0, t < 0.12 ? -0.25 : 0.02],
        k: 30,
        mv: 0.65,
        fn() {
          sfx.gun();
          P.kn.x -= Math.sin(P.yaw) * 3;
          P.kn.z -= Math.cos(P.yaw) * 3;
          missile(P.yaw, {
            v: 42,
            life: 0.55,
            n: 32,
            r: 0.35,
            size: 0.18,
            mesh: shotMesh('fireball', 0.8),
            pierce: 1,
            so: { kb: 9 },
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.75 * s,
        at: [0.16 * s],
        arm: (t) => [0, t < 0.2 ? -0.35 : 0.05],
        k: 26,
        mv: 0.3,
        fn() {
          sfx.gun(1);
          shake(0.3);
          const w = W;
          for (const o of [-0.2, 0, 0.2])
            shoot({
              x: P.pos.x,
              z: P.pos.z,
              yaw: P.yaw + o,
              v: 28,
              life: 0.55,
              dmg: 6,
              size: 0.22,
              color: w.color,
              mesh: shotMesh('fireball', 1),
              end: (q) =>
                burst(q.x, q.z, 2.6, 30 * w.mult, 0xff9a3a, { heavy: 1, st: [['burn', 22]] }),
            });
        },
      };
    },
  },
];

export { WEAPONS_CLASSIC };
