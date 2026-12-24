// The first finds, Number Two to Toxic Trait Flail, and the effects only they use: the fissure, goo, stink puddles, the boomerang.
import { THREE, V, TAU, rnd, clamp, dist, yawTo } from '../../core/core.js';
import { SW } from '../../animation/models.js';
import { puff, sparks, ringFx, sfx } from '../../effects/fx.js';
import { P, L, has, shake, hitstop, aim } from '../../core/state.js';
import { shoot, foes, near, thrown } from '../../combat/combat.js';
import { mow, props, breakProp } from '../../world/world.js';
import { num } from '../../ui/ui.js';
import { scene as SC } from '../../core/core.js';
import { solid as SOL } from '../../world/world.js';
import {
  W,
  later,
  strike,
  slowE,
  setW,
  spd,
  rolled,
  firstHit,
  sw,
  lite,
  ez,
  arc,
  ender,
  endCombo,
  kf,
  hump,
  ahead,
  step,
  line,
  slam,
  missile,
  onFloor,
} from './weaponMoves.js';
import { spawnGroundFissure, spawnPoisonCloud } from '../../animation/projectiles.js';

// Timber: a crack runs away from the axe, erupting piece by piece, then stays open for a couple of seconds and slows whoever crosses it
function fissure(len, n, life) {
  const w = W,
    x = P.pos.x,
    z = P.pos.z,
    y = P.yaw,
    sx = Math.sin(y),
    cz = Math.cos(y),
    seen = new Set();
  let t = 0;
  // the glowing crack lasts as long as its slow does
  spawnGroundFissure(SC, onFloor(P.pos), V(sx, 0, cz), 7, (len + 1.5) / 7, 0xff9a3a, life);
  for (let i = 1; i <= 8; i++)
    later(i * 0.04, () => {
      const d = 1.2 + (i * len) / 8,
        px = x + sx * d,
        pz = z + cz * d;
      puff(8, px, 0.3, pz, 0xcdb58a, { spd: 4, up: 3.5, size: 0.9, power: 0.4 });
      puff(3, px, 0.5, pz, w.color, { spd: 2, up: 4, size: 0.5, life: 0.4 });
      sfx.slam();
      mow(px, pz, 1.3);
      for (const e of near(px, pz, 1.2, false))
        if (!seen.has(e)) {
          seen.add(e);
          strike(e, n, y, { kb: 4, stun: 0.3, silent: 1, hs: 0.02 });
        }
    });
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      if (Math.random() < dt * 16) {
        const d = rnd(1.2, len + 1.2);
        puff(
          1,
          x + sx * d + rnd(-0.3, 0.3),
          0.2,
          z + cz * d + rnd(-0.3, 0.3),
          Math.random() < 0.5 ? 0xff9a3a : 0x8a6a44,
          { spd: 0.4, up: 2.5, size: 0.4, life: 0.5 },
        );
      }
      for (const e of foes()) {
        const dx = e.pos.x - x,
          dz = e.pos.z - z,
          f = dx * sx + dz * cz,
          q = dx * cz - dz * sx;
        if (f > 0 && f < len + 2 && Math.abs(q) < 1.1 + e.r * 0.5) slowE(e, 'fis', 0.5, 0.4);
      }
      return t >= life;
    },
  });
}
// Clingy Ex: goo stacks slow 15% each, four root the target; the stacks fade after 4 s, or a Blocked and Reported detonates them
function goo(e) {
  if (e.dead || e.st === 'spawn') return;
  e.gooT = 4;
  if (e.rootT > 0) return;
  e.goo = Math.min(4, (e.goo || 0) + 1);
  puff(4, e.pos.x, 1, e.pos.z, 0x8cf06a, { size: 0.6, life: 0.35, spd: 1.5 });
  if (!e.gooOn) {
    e.gooOn = 1;
    L.haz.push({
      end() {
        e.gooOn = 0;
      },
      u(dt) {
        if (e.dead || !e.goo) {
          e.gooOn = 0;
          return true;
        }
        if (e.rootT > 0) {
          if ((e.rootT -= dt) <= 0) {
            e.goo = 2;
            e.gooT = 3;
            slowE(e, 'goo', 0.7, 3);
          }
        } else if ((e.gooT -= dt) <= 0) {
          e.goo = 0;
          e.gooOn = 0;
          return true;
        }
        if (Math.random() < dt * 7)
          puff(
            1,
            e.pos.x + rnd(-0.3, 0.3),
            rnd(0.4, 1.4) * e.f.s,
            e.pos.z + rnd(-0.3, 0.3),
            0x8cf06a,
            { size: 0.45, life: 0.35, spd: 0.4 },
          );
        return false;
      },
    });
  }
  if (e.goo >= 4 && !e.boss) {
    e.rootT = 1.5;
    slowE(e, 'root', 0.03, 1.5);
    num(e.pos.x, 2.6 * e.f.s, e.pos.z, 'Stuck', '#8cf06a', 20);
  } else slowE(e, 'goo', 1 - (e.boss ? 0.08 : 0.15) * e.goo, 4);
}
const glob = (yaw, n, so, k = 1) => {
  const w = W;
  shoot({
    x: P.pos.x,
    z: P.pos.z,
    yaw,
    color: w.color,
    dmg: 0,
    v: 30,
    life: 0.5,
    size: 0.2,
    r: 0.3,
    opts: { kb: 0, silent: 1 },
    hit(e) {
      const q = W;
      setW(w);
      strike(e, n, yaw, so);
      for (let i = 0; i < k; i++) goo(e);
      setW(q);
    },
  });
};
function popGoo(n) {
  let c = 0;
  for (const e of foes()) {
    const g = e.goo;
    if (!g) continue;
    e.goo = 0;
    e.rootT = 0;
    if (e.sl) {
      delete e.sl.goo;
      delete e.sl.root;
    }
    c++;
    puff(10, e.pos.x, 1, e.pos.z, 0x8cf06a, { spd: 5, up: 3, size: 0.8, life: 0.4 });
    ringFx(e.pos.x, e.pos.z, 1.6, 0x8cf06a, 0.35);
    strike(e, n * g, yawTo(P.pos, e.pos), { heavy: 1, kb: 3 + g * 2, big: g >= 4, sk: g * 0.5 });
  }
  if (c) {
    sfx.boom(1);
    shake(0.3);
  }
  return c;
}
// The Number Two: a lobbed pie that splats into a stink puddle that slows and builds poison; a stagger on the first touch when big
const PG = [
  [0.2, 0, 0x6b4423],
  [0.15, 0.2, 0x7d5230],
  [0.1, 0.37, 0x8c5e38],
].map(([r, y, c]) => [
  new THREE.SphereGeometry(r, 10, 8),
  y,
  new THREE.MeshBasicMaterial({ color: c }),
]);
function puddle(c, r, life, stag) {
  const w = W,
    seen = new Set();
  let t = 0,
    tick = 0;
  ringFx(c.x, c.z, r, 0x6b4a1c, 0.4);
  puff(14, c.x, 0.4, c.z, 0x6b4423, { spd: r * 2.4, up: 3, size: 0.9, life: 0.4, power: 0.4 });
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      tick -= dt;
      if (Math.random() < dt * 30) {
        const a = rnd(TAU),
          d = rnd(r);
        puff(
          1,
          c.x + Math.sin(a) * d,
          rnd(0.1, 0.9),
          c.z + Math.cos(a) * d,
          Math.random() < 0.5 ? 0x6b4423 : 0x9fd86a,
          { size: 0.7, life: 0.5, spd: 0.5 },
        );
      }
      const k = W;
      setW(w);
      for (const e of near(c.x, c.z, r, false)) {
        slowE(e, 'mud', 0.5, 0.5);
        if (stag && !seen.has(e)) {
          seen.add(e);
          strike(e, 2, rnd(TAU), { kb: 0, stun: 0.5, silent: 1, sk: 0.4 });
        }
      }
      if (tick <= 0) {
        tick = 0.5;
        for (const e of near(c.x, c.z, r, false))
          strike(e, 3, rnd(TAU), { kb: 0, silent: 1, sk: 1.1 });
      }
      setW(k);
      return t >= life;
    },
  });
}
function lob(r, n, life, stag) {
  const w = W,
    d = clamp(dist(P.pos, aim), 3, 11),
    T = d / 17,
    m = new THREE.Group();
  for (const [g, y, mt] of PG) {
    const b = new THREE.Mesh(g, mt);
    b.position.y = y - 0.2;
    m.add(b);
  }
  let t = 0;
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      m.position.y = 1.05 + Math.sin(Math.min(1, t / T) * Math.PI) * 2.2;
      m.rotation.y += 9 * dt;
      return t > T + 0.2;
    },
  });
  shoot({
    mesh: m,
    x: P.pos.x,
    z: P.pos.z,
    yaw: P.yaw,
    v: 17,
    life: T,
    r: 0.35,
    dmg: 0,
    color: 0x6b4423,
    opts: { kb: 0, silent: 1 },
    end(q) {
      const k = W;
      setW(w);
      sfx.slap();
      shake(0.15);
      puddle(V(q.x, 0, q.z), r, life, stag);
      for (const e of near(q.x, q.z, r, false))
        strike(e, n, yawTo(q, e.pos), { kb: 3, stun: stag ? 0.4 : 0, heavy: stag ? 1 : 0 });
      mow(q.x, q.z, r);
      setW(k);
    },
  });
}
// Comeback Era: spins out, turns, and comes home to the player, cutting each foe once per leg; cv bends the outward path
function rang(yaw, n, dst, cv, so) {
  const w = W,
    m = thrown('comeback', 1),
    q = m.position;
  q.set(P.pos.x + Math.sin(yaw) * 0.8, 1.1, P.pos.z + Math.cos(yaw) * 0.8);
  SC.add(m);
  let d = 0,
    t = 0,
    out = true,
    seen = new Set(),
    y = yaw;
  L.haz.push({
    end() {
      m.removeFromParent();
    },
    u(dt) {
      t += dt;
      m.rotation.y += 24 * dt;
      let v;
      if (out) {
        v = Math.max(5, 24 * (1 - d / dst));
        d += v * dt;
        y += cv * dt;
        const nx = q.x + Math.sin(y) * v * dt,
          nz = q.z + Math.cos(y) * v * dt;
        if (SOL(nx, nz) || d >= dst) {
          out = false;
          seen = new Set();
        } else {
          q.x = nx;
          q.z = nz;
        }
      } else {
        y = yawTo(q, P.pos);
        v = 14 + t * 10;
        q.x += Math.sin(y) * v * dt;
        q.z += Math.cos(y) * v * dt;
      }
      puff(1, q.x, 1.1, q.z, w.color, { size: 0.4, life: 0.2, spd: 0.2 });
      for (const e of foes())
        if (!seen.has(e) && dist(e.pos, q) < e.r + 0.8) {
          seen.add(e);
          const k = W;
          setW(w);
          strike(e, out ? n : n * 0.9, y, so);
          setW(k);
        }
      for (const p of [...props])
        if (!p.pillar && dist(p, q) < p.r + 0.6) breakProp(p, { x: Math.sin(y), z: Math.cos(y) });
      return (!out && dist(q, P.pos) < 0.9) || t > 4;
    },
  });
}
const WEAPONS_FIRST = [
  {
    id: 'numbertwo',
    name: 'The Number Two',
    kind: 'Toilet cannon',
    floor: 1,
    ranged: 1,
    grades: { arc: 'B', dex: 'D' },
    status: ['disease', 24],
    color: 0x8a5a2c,
    cost: { light: 9, heavy: 26 },
    icons: ['bullet', 'flame'],
    moves: [
      'Stinky Lob: The bowl fires a steaming pie; the puddle it leaves slows and builds rot',
      'Bombastic Side Eye: A huge splat and a big puddle; whoever stands in it staggers',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.5 * s,
        at: [0.16 * s],
        cancel: 0.36 * s,
        arm: (t) => [0, t < 0.14 ? -0.35 : 0.02],
        k: 28,
        mv: 0.55,
        fn() {
          sfx.shot();
          lob(1.7, 10, 2.5, 0);
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.85 * s,
        at: [0.34 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.3 ? 0 : 1],
        k: 20,
        mv: 0.2,
        fn() {
          sfx.pop();
          shake(0.2);
          lob(2.9, 26, 3.5, 1);
        },
      };
    },
  },
  {
    id: 'chopped',
    name: 'Chopped',
    kind: 'Greataxe',
    floor: 0,
    grades: { str: 'B' },
    status: null,
    color: 0xc0c8d4,
    cost: { light: 13, heavy: 30 },
    icons: ['slam', 'slash'],
    moves: [
      'Chop Chop: Slow, huge arcs that cleave through a crowd',
      'Let It Rip: Spin for over a second, hitting over and over while you keep moving',
      'Wood Chipper: Third swing winds all the way round for a huge staggering sweep',
      'Timber!: Light, light, then heavy: an overhead cleave that leaves a slowing fissure',
      'Shoulder Chop: Swing right after a roll to lunge into a heavy chop',
    ],
    light() {
      const s = spd();
      if (rolled()) {
        firstHit();
        return sw(s, {
          clip: 'dash',
          d: 0.6,
          at: 0.2,
          cn: 0.42,
          poise: 1,
          k: 28,
          mv: 0.2,
          p0: SW.h[0],
          p1: SW.h[1],
          tw: [0.9, -0.8],
          lb: 0.16,
          ln: 12,
          lt: 0.04,
          r: 4.3,
          a: 2.5,
          n: 20,
          flip: -1,
          kb: 13,
          stun: 0.2,
          hs: 0.06,
          sh: 0.22,
          life: 0.3,
          snd: sfx.swing,
        });
      }
      const c = lite(3);
      if (c < 2)
        return sw(s, {
          clip: c ? 'chop2' : 'chop1',
          d: 0.62,
          at: 0.3,
          cn: 0.44,
          poise: 1,
          k: 24,
          mv: 0.3,
          p0: SW[c ? 'b' : 'h'][0],
          p1: SW[c ? 'b' : 'h'][1],
          tw: c ? [-0.9, 0.8] : [0.9, -0.8],
          ln: 5,
          lb: 0.1,
          lt: 0.12,
          r: 4.3,
          a: 3,
          n: 22,
          flip: c ? 1 : -1,
          kb: 9,
          hs: 0.04,
          sh: 0.15,
          life: 0.34,
          snd: sfx.swing,
        });
      return {
        clip: 'windup',
        dur: 0.9 * s,
        at: [0.5 * s],
        cancel: 0.66 * s,
        bufT: 0.4,
        poise: 1,
        k: 30,
        mv: 0.3,
        arm: (t) => (t < 0.12 * s ? [1.9, -0.1] : t < 0.5 * s ? [2.4, 0] : [-2.4, 0]),
        twist: (t) =>
          t < 0.5 * s ? 1.1 * ez(t, 0, 0.42 * s) : 1.1 - 3.3 * ez(t, 0.5 * s, 0.62 * s),
        lean: (t) => (t < 0.5 * s ? -0.15 : 0.4),
        crouch: (t) => (t < 0.5 * s ? 0.88 : 1),
        lunge: (t) => (t > 0.44 * s && t < 0.6 * s ? 7 : 0),
        fn() {
          sfx.swing();
          sfx.slam();
          ringFx(P.pos.x, P.pos.z, 4, W.color, 0.3);
          arc(4.8, 3.8, 30, {
            flip: -1,
            kb: 16,
            stun: 0.6,
            heavy: 1,
            hs: 0.09,
            sh: 0.4,
            life: 0.34,
            tilt: 0.1,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'cleave',
          dur: 1.1 * s,
          at: [0.6 * s],
          cancel: 0.84 * s,
          bufT: 0.4,
          poise: 1,
          k: 20,
          mv: 0.1,
          arm: (t) =>
            kf(t / s, [
              [0, 0.2, -1],
              [0.25, 0, -2.4],
              [0.58, 0, -2.4],
              [0.66, 0, 0.7],
              [1.1, 0, 0.6],
            ]),
          lean: (t) => (t < 0.58 * s ? -0.5 : 0.8),
          crouch: (t) => (t < 0.58 * s ? 0.92 : t < 0.8 * s ? 0.74 : 1),
          hop: (t) => hump(t, 0.3 * s, 0.6 * s, 0.9),
          lunge: (t) => (t > 0.3 * s && t < 0.58 * s ? 5 : 0),
          twist: (t) =>
            t < 0.58 * s ? 0.5 * ez(t, 0, 0.5 * s) : 0.5 - 0.6 * ez(t, 0.58 * s, 0.7 * s),
          fn() {
            sfx.slam();
            sfx.swing();
            const p = ahead(2.2);
            puff(14, p.x, 0.4, p.z, 0xcdb58a, { spd: 6, up: 3, size: 1, power: 0.4 });
            arc(3.8, 2.4, 28, {
              flip: -1,
              tilt: 1.4,
              y: 1.4,
              kb: 7,
              stun: 0.7,
              heavy: 1,
              hs: 0.1,
              sh: 0.45,
              life: 0.32,
            });
            fissure(7, 8, 2.8);
          },
        };
      }
      return {
        clip: 'whirl',
        dur: 1.35 * s,
        at: [...Array(8)].map((_, i) => (0.18 + i * 0.14) * s),
        poise: 1,
        arm: (t) => [Math.sin(t * 24) * 2.4, 0],
        twist: (t) => (-t / (1.35 * s)) * TAU * 2.6,
        lean: 0.3,
        crouch: 0.92,
        k: 26,
        mv: 0.85,
        fn(i) {
          sfx.swing();
          if (i === 7) sfx.slam();
          arc(3.8, 6.28, i === 7 ? 22 : 7, {
            kb: i === 7 ? 11 : 1,
            stun: i === 7 ? 0.4 : 0.1,
            life: 0.2,
            heavy: i === 7 ? 1 : 0,
            hs: i === 7 ? 0.08 : 0,
            sh: i === 7 ? 0.3 : 0,
          });
        },
      };
    },
  },
  {
    id: 'clingy',
    name: 'Clingy Ex',
    kind: 'Goo gun',
    floor: 2,
    ranged: 1,
    grades: { dex: 'B', arc: 'C' },
    status: null,
    color: 0x8cf06a,
    cost: { light: 5, heavy: 26 },
    icons: ['bullet', 'thread'],
    moves: [
      'Texts at 3 AM: Fast goo globs; each one that lands sticks and slows 15%, and four stacks root the foe',
      'Blocked and Reported: Detonates all the goo on every foe for damage per stack',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.28 * s,
        at: [0.07 * s],
        cancel: 0.2 * s,
        arm: (t) => [0, t < 0.07 ? -0.2 : 0.03],
        k: 42,
        mv: 0.65,
        fn() {
          sfx.pew?.();
          sfx.shot();
          glob(P.yaw + rnd(-0.05, 0.05), 6, { kb: 1 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.7 * s,
        at: [0.22 * s],
        arm: (t) => [0, t < 0.2 ? -0.4 : 0.05],
        k: 26,
        mv: 0.3,
        fn() {
          sfx.gun(1);
          if (!popGoo(10)) glob(P.yaw, 14, { kb: 3, heavy: 1 }, 2);
        },
      };
    },
  },
  {
    id: 'skillet',
    name: 'Bussin Skillet',
    kind: 'Flaming pan',
    floor: 0,
    grades: { str: 'C', dex: 'C' },
    status: ['burn', 11],
    color: 0xff8a3a,
    cost: { light: 9, heavy: 22 },
    icons: ['slam', 'shield'],
    moves: [
      'Bonk Appetit: Big BONK swings with a pan straight off the fire; strong knockback, builds burn',
      'Return to Sender: A swat that stuns and opens a short parry window',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.46 * s,
        at: [0.18 * s],
        cancel: 0.34 * s,
        poise: 1,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.16 ? 0 : 1],
        k: 26,
        mv: 0.35,
        lunge: (t) => (t < 0.2 ? 4 : 0),
        fn() {
          sfx.parry(0.6);
          sfx.slap();
          shake(0.2);
          hitstop(0.04);
          arc(3, 1.8, 17, { flip: c ? 1 : -1, kb: 14, stun: 0.2, life: 0.2 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.66 * s,
        at: [0.04 * s, 0.24 * s],
        poise: 1,
        arm: (t) => SW.t[t < 0.22 ? 0 : 1],
        k: 24,
        mv: 0.25,
        fn(i) {
          if (!i) {
            sfx.swing();
            P.parry = Math.max(P.parry, 0.5 * (1 + 0.4 * has('iron')));
          } else {
            sfx.parry(1);
            sfx.slap();
            shake(0.25);
            hitstop(0.05);
            arc(3, 2.3, 18, { heavy: 1, kb: 11, stun: 1.1, life: 0.22 });
          }
        },
      };
    },
  },
  {
    id: 'comeback',
    name: 'Comeback Era',
    kind: 'Thunderbolt',
    floor: 1,
    ranged: 1,
    grades: { dex: 'A' },
    status: ['shock', 15],
    color: 0xffe34a,
    cost: { light: 7, heavy: 24 },
    icons: ['arrow', 'recall'],
    moves: [
      'Comeback Arc: Throws a spinning thunderbolt that hits on the way out and on the way back, building shock',
      'Villain Era: Three thunderbolts at once, in a fan',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.4 * s,
        at: [0.13 * s],
        cancel: 0.3 * s,
        arm: (t) => [0, t < 0.12 ? -0.3 : 0.03],
        k: 34,
        mv: 0.6,
        fn() {
          sfx.shot();
          rang(P.yaw, 12, 9, 0, { kb: 3 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.64 * s,
        at: [0.22 * s],
        arm: (t) => [0, t < 0.2 ? -0.4 : 0.05],
        k: 26,
        mv: 0.3,
        fn() {
          sfx.shot();
          shake(0.15);
          for (const o of [-0.5, 0, 0.5]) rang(P.yaw + o, 10, 8.5, -o * 1.8, { kb: 3, heavy: 1 });
        },
      };
    },
  },
  {
    id: 'spear',
    name: 'Lowkey Spear',
    kind: 'Spear',
    floor: 0,
    grades: { dex: 'C', str: 'D' },
    status: null,
    color: 0xd9c9a0,
    cost: { light: 8, heavy: 24 },
    icons: ['pierce', 'dash'],
    moves: [
      'Lowkey Pokes: Three long pokes in a line',
      'Highkey Vault: Vault over the crowd and stab where you land',
      'Skewer Era: Fourth poke is a long lunging impale',
      'Plunge Pole: Light, light, then heavy: vault sky high and dive-bomb',
      'Sprint Poke: Poke right after a roll to lunge through the line',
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
          l0: -0.3,
          l1: 0.6,
          c0: 0.86,
          ln: 17,
          lb: 0.1,
          lt: 0.12,
          k: 46,
          mv: 0.1,
          snd: sfx.dash,
          go() {
            line(7, 1.1, 15, { kb: 7, hs: 0.05, sh: 0.2 });
          },
        });
      }
      const c = lite(4);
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
            line(5.6, 1.1, 9, { kb: 2, hs: 0.02 });
          },
        });
      if (c === 2)
        return sw(s, {
          clip: 'sweep',
          d: 0.42,
          at: 0.16,
          cn: 0.28,
          p0: SW.h[0],
          p1: SW.h[1],
          tw: [0.9, -0.9],
          l0: -0.1,
          l1: 0.3,
          ln: 5,
          r: 4.6,
          a: 2.5,
          n: 10,
          flip: -1,
          kb: 7,
          stun: 0.25,
          hs: 0.04,
          life: 0.28,
          snd: sfx.swing,
        });
      return sw(s, {
        clip: 'impale',
        d: 0.52,
        at: 0.22,
        cn: 0.36,
        p0: [1, 0.8],
        p1: [0, 0],
        tw: [1, -0.6],
        l0: -0.3,
        l1: 0.7,
        c0: 0.84,
        ln: 16,
        lb: 0.12,
        lt: 0.12,
        k: 42,
        mv: 0.1,
        snd() {
          sfx.dash();
          sfx.cut();
        },
        go() {
          const p = ahead(5.5);
          sparks(10, p.x, 1.1, p.z, W.color, { dir: P.yaw, cone: 0.5, spd: 10 });
          line(7.4, 1.3, 17, { heavy: 1, kb: 9, stun: 0.5, hs: 0.08, sh: 0.3, sk: 1.5 });
        },
      });
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'plunge',
          dur: 0.95 * s,
          at: [0.12 * s, 0.66 * s],
          thru: 1,
          bufT: 0.3,
          poise: 1,
          k: 38,
          mv: 0,
          arm: (t) => (t < 0.12 * s ? [0.5, 0.2] : t < 0.5 * s ? [0, -1.3] : [0, 1.6]),
          twist: (t) => (t < 0.12 * s ? 0.6 : -0.3),
          lean: (t) => (t < 0.12 * s ? -0.4 : t < 0.5 * s ? -0.1 : 0.9),
          crouch: (t) => (t < 0.12 * s ? 0.8 : t > 0.66 * s && t < 0.8 * s ? 0.72 : 1),
          hop: (t) => hump(t, 0.12 * s, 0.66 * s, 3),
          lunge: (t) => (t > 0.12 * s && t < 0.62 * s ? 15 : 0),
          fn(i) {
            if (!i) {
              sfx.dash();
              P.inv = Math.max(P.inv, 0.62 * s);
              puff(10, P.pos.x, 0.3, P.pos.z, 0xcdb58a, { spd: 4, up: 2, size: 0.7 });
            } else {
              sfx.slam();
              sfx.boom(1);
              hitstop(0.06);
              const o = { stun: 0.6, hs: 0.08, sh: 0.2, kb: 7, wave: 0xcdb58a };
              slam({ x: P.pos.x, z: P.pos.z }, 2.9, 20, o);
              line(4.6, 1.3, 10, { heavy: 1, kb: 6, sk: 1.5 });
            }
          },
        };
      }
      return {
        clip: 'vault',
        dur: 0.72 * s,
        at: [0.08 * s, 0.5 * s],
        thru: 1,
        bufT: 0.3,
        arm: (t) => (t < 0.46 * s ? [0, -0.9] : [0, 0]),
        lean: (t) => (t < 0.08 * s ? -0.3 : t < 0.46 * s ? 0.5 : 0.2),
        hop: (t) => hump(t, 0.08 * s, 0.5 * s, 1.9),
        k: 36,
        mv: 0,
        lunge: (t) => (t > 0.08 * s && t < 0.46 * s ? 15 : 0),
        fn(i) {
          if (!i) {
            sfx.dash();
            P.inv = Math.max(P.inv, 0.46 * s);
          } else {
            sfx.slam();
            shake(0.25);
            puff(10, P.pos.x, 0.3, P.pos.z, 0xcdb58a, { spd: 6, up: 2, size: 0.8 });
            line(5, 1.5, 32, { heavy: 1, kb: 6, sk: 1.5, hs: 0.05 });
          }
        },
      };
    },
  },
  {
    id: 'buckler',
    name: 'The Ick Shield',
    kind: 'Sword and buckler',
    floor: 0,
    grades: { str: 'D', dex: 'D' },
    status: ['poison', 13],
    color: 0xb6e04a,
    cost: { light: 7, heavy: 20 },
    icons: ['slash', 'shield'],
    moves: [
      'Slay Slashes: Three quick cuts with a fang still wet with venom',
      'Back Off Bash: The toad on the shield headbutts them; opens a parry window',
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: (c === 2 ? 0.34 : 0.24) * s,
        at: [0.08 * s],
        cancel: 0.16 * s,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.07 ? 0 : 1],
        k: 38,
        mv: 0.5,
        lunge: (t) => (t < 0.1 ? 4 : 0),
        fn() {
          sfx.cut();
          arc(c === 2 ? 3.3 : 2.9, c === 2 ? 1.9 : 1.6, c === 2 ? 13 : 9, {
            flip: c % 2 ? 1 : -1,
            kb: c === 2 ? 5 : 2,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.5 * s,
        at: [0.14 * s],
        poise: 1,
        arm: (t) => SW.t[t < 0.12 ? 0 : 1],
        k: 30,
        mv: 0.25,
        lunge: (t) => (t < 0.2 ? 5 : 0),
        fn() {
          sfx.slam();
          shake(0.25);
          hitstop(0.04);
          P.parry = Math.max(P.parry, 0.4 * (1 + 0.4 * has('iron')));
          arc(2.6, 1.7, 16, { heavy: 1, kb: 13, stun: 0.6, life: 0.2 });
        },
      };
    },
  },
  {
    id: 'cleaver',
    name: 'Let Him Cook',
    kind: 'Cleaver',
    floor: 0,
    grades: { str: 'B', vig: 'D' },
    status: ['bleed', 20],
    color: 0xb8503c,
    cost: { light: 11, heavy: 26 },
    icons: ['slam', 'slash'],
    moves: [
      'Cook Chops: Slow butcher chops; every third one bites deep and builds a lot of bleed',
      "You're Cooked: An overhead chop that splits the ground",
    ],
    light() {
      const c = step(3),
        s = spd();
      return {
        dur: 0.5 * s,
        at: [0.2 * s],
        cancel: 0.36 * s,
        poise: 1,
        arm: (t) => SW.v[t < 0.18 ? 0 : 1],
        k: 24,
        mv: 0.3,
        lunge: (t) => (t < 0.26 ? 4 : 0),
        fn() {
          sfx.swing();
          arc(3, 1.6, c === 2 ? 30 : 20, {
            kb: c === 2 ? 6 : 3,
            sk: c === 2 ? 2.4 : 1,
            heavy: c === 2 ? 1 : 0,
          });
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
        k: 18,
        mv: 0.15,
        fn() {
          // the ground splits from his feet to the far side of the slam
          const fwd = V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
          spawnGroundFissure(SC, onFloor(P.pos), fwd, 4, 1.15, 0xb8503c, 0.7);
          slam(ahead(2.1), 2.5, 44, { sk: 1.8, stun: 0.4, ring: 0 });
        },
      };
    },
  },
  {
    id: 'slingstaff',
    name: 'Yeet Stick',
    kind: 'Giant slingshot',
    floor: 0,
    ranged: 1,
    grades: { dex: 'C', str: 'D' },
    status: null,
    color: 0xc8d08a,
    cost: { light: 8, heavy: 22 },
    icons: ['bullet', 'arrow'],
    moves: ['Yeet: Lobs a stone that stuns for a moment', 'Triple Yeet: Three stones in a spread'],
    light() {
      const s = spd();
      return {
        dur: 0.44 * s,
        at: [0.12 * s],
        cancel: 0.34 * s,
        arm: (t) => [0, t < 0.12 ? -0.3 : 0.02],
        k: 30,
        mv: 0.65,
        fn() {
          sfx.shot();
          missile(P.yaw, { v: 25, life: 0.6, n: 12, size: 0.2, so: { stun: 0.45, kb: 3 } });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.6 * s,
        at: [0.2 * s],
        arm: (t) => [0, t < 0.2 ? -0.4 : 0.05],
        k: 26,
        mv: 0.35,
        fn() {
          sfx.shot();
          shake(0.15);
          for (const o of [-0.26, 0, 0.26])
            missile(P.yaw + o, { v: 24, life: 0.55, n: 10, size: 0.2, so: { stun: 0.4, kb: 4 } });
        },
      };
    },
  },
  {
    id: 'sickle',
    name: 'Situationship Sickle',
    kind: 'Chain sickle',
    floor: 1,
    grades: { dex: 'B', arc: 'C' },
    status: ['bleed', 14],
    color: 0xd7dde6,
    cost: { light: 10, heavy: 26 },
    icons: ['recall', 'thread'],
    moves: [
      'Mixed Signals: Medium arcs, one hand then the other',
      'Come Back Here: Hurl the sickle and drag the foes back to you',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.38 * s,
        at: [0.13 * s],
        cancel: 0.27 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.12 ? 0 : 1],
        k: 30,
        mv: 0.5,
        lunge: (t) => (t < 0.15 ? 4 : 0),
        fn() {
          sfx.cut();
          arc(4.2, 2.1, 15, { flip: c ? 1 : -1, kb: 3 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.66 * s,
        at: [0.24 * s],
        arm: (t) => SW.t[t < 0.22 ? 0 : 1],
        k: 24,
        mv: 0.3,
        fn() {
          sfx.dash();
          shake(0.2);
          line(8.5, 1.7, 24, { kb: -12, sk: 1.4, heavy: 1 });
        },
      };
    },
  },
  {
    id: 'tonfa',
    name: 'NPC Beaters',
    kind: 'Shock batons',
    floor: 1,
    grades: { dex: 'A', str: 'D' },
    status: ['shock', 9],
    color: 0xffe34a,
    cost: { light: 6, heavy: 22 },
    icons: ['fist', 'slide'],
    moves: [
      'NPC Combo: Four very fast strikes that build stagger and shock',
      'Side Quest Spin: A spinning flurry all around you',
    ],
    light() {
      const c = step(4),
        s = spd();
      return {
        dur: (c === 3 ? 0.3 : 0.17) * s,
        at: [0.05 * s],
        cancel: 0.1 * s,
        arm: (t) => SW[c % 2 ? 'b' : 'h'][t < 0.05 ? 0 : 1],
        armB: c % 2 ? () => [1, 0.1] : () => [-0.9, 0.1],
        k: 48,
        mv: 0.6,
        lunge: (t) => (t < 0.1 ? 6 : 0),
        fn() {
          sfx.cut();
          arc(c === 3 ? 2.7 : 2.2, c === 3 ? 2.4 : 1.5, c === 3 ? 9 : 5, {
            flip: c % 2 ? 1 : -1,
            kb: c === 3 ? 6 : 1,
            stun: c === 3 ? 0.5 : 0.12,
          });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.62 * s,
        at: [0.1, 0.2, 0.3, 0.4, 0.5].map((t) => t * s),
        arm: (t) => [Math.sin(t * 26) * 2.2, 0],
        armB: (t) => [-Math.sin(t * 26) * 2.2, 0],
        k: 46,
        mv: 0.35,
        fn(i) {
          sfx.swing();
          arc(2.7, 6.28, i === 4 ? 11 : 6, { kb: i === 4 ? 9 : 1, stun: 0.15, life: 0.18 });
        },
      };
    },
  },
  {
    id: 'hornbow',
    name: 'No Cap Bow',
    kind: 'Bow',
    floor: 1,
    ranged: 1,
    grades: { dex: 'B', str: 'D' },
    status: null,
    color: 0xe6d6a8,
    cost: { light: 7, heavy: 26 },
    icons: ['arrow', 'pierce'],
    moves: [
      'No Cap Shot: A quick arrow',
      'Caught in 4K: A drawn arrow that pierces everything in its path',
      'Say Less: Third shot turns the bow flat and looses three at once',
      'It Is What It Rains: Light, light, then heavy: three volleys into the sky that come down on the crowd',
      'Drive-By: Shoot right after a roll from a low slide',
    ],
    light() {
      const s = spd(),
        arrow = (yaw, n, o = {}) =>
          missile(yaw, {
            v: 36,
            life: 0.6,
            n,
            size: 0.14,
            mesh: thrown('arrow', 0.95),
            so: { kb: 3 },
            ...o,
          });
      if (rolled()) {
        firstHit();
        return {
          clip: 'slide',
          dur: 0.42 * s,
          at: [0.1 * s],
          cancel: 0.28 * s,
          bufT: 0.36,
          arm: (t) => [0, t < 0.1 ? -0.2 : 0.03],
          k: 36,
          mv: 0.1,
          crouch: 0.72,
          lunge: (t) => (t < 0.22 * s ? 12 : 0),
          fn() {
            sfx.dash();
            sfx.shot();
            puff(6, P.pos.x, 0.2, P.pos.z, 0xcdb58a, { spd: 3, size: 0.6 });
            arrow(P.yaw, 20, { pierce: 1, v: 40, so: { kb: 6, stun: 0.25, hs: 0.03 } });
          },
        };
      }
      const c = lite(3);
      if (c < 2)
        return {
          clip: 'shot',
          dur: 0.34 * s,
          at: [0.1 * s],
          cancel: 0.26 * s,
          bufT: 0.36,
          arm: (t) => [0, t < 0.1 ? -0.2 : 0.03],
          k: 34,
          mv: 0.7,
          fn() {
            sfx.shot();
            arrow(P.yaw, 13);
          },
        };
      return {
        clip: 'fan',
        dur: 0.44 * s,
        at: [0.16 * s],
        cancel: 0.32 * s,
        bufT: 0.36,
        arm: (t) => [0, t < 0.16 ? -0.3 : 0.03],
        k: 34,
        mv: 0.4,
        fn() {
          sfx.shot();
          sfx.shot();
          for (const d of [-0.2, 0, 0.2]) arrow(P.yaw + d, 11, { so: { kb: 5 } });
        },
      };
    },
    heavy() {
      const s = spd();
      if (ender()) {
        endCombo();
        return {
          clip: 'rain',
          dur: 0.96 * s,
          at: [0.24, 0.38, 0.52].map((t) => t * s),
          bufT: 0.36,
          arm: () => [0, -1.6],
          k: 30,
          mv: 0.15,
          lean: -0.3,
          fn(i) {
            sfx.shot();
            // up it goes; it lands on the crowd where he aims, a moment later
            const d = clamp(dist(aim, P.pos), 3, 11),
              c = { x: P.pos.x + Math.sin(P.yaw) * d, z: P.pos.z + Math.cos(P.yaw) * d };
            puff(5, P.pos.x, 2, P.pos.z, W.color, { spd: 2, up: 9, size: 0.4, life: 0.3 });
            if (!i) ringFx(c.x, c.z, 3.4, W.color, 0.9);
            for (let j = 0; j < 4; j++)
              later(0.42 + j * 0.05, () => {
                const a = rnd(TAU),
                  r = Math.sqrt(Math.random()) * 2.8,
                  x = c.x + Math.sin(a) * r,
                  z = c.z + Math.cos(a) * r;
                for (let h = 0; h < 4; h++)
                  puff(1, x, 0.3 + h * 0.8, z, W.color, { size: 0.4, life: 0.18, spd: 0.2 });
                puff(3, x, 0.2, z, 0xcdb58a, { spd: 3, up: 2, size: 0.6 });
                sfx.hit();
                for (const e of near(x, z, 1.5))
                  strike(e, 9, yawTo({ x, z }, e.pos), { kb: 2, stun: 0.15, silent: 1 });
              });
          },
        };
      }
      return {
        clip: 'draw',
        dur: 0.78 * s,
        at: [0.46 * s],
        arm: (t) => [0, t < 0.44 ? -0.5 : 0.05],
        k: 22,
        mv: 0.15,
        step() {
          if (P.t < 0.44 * s)
            puff(
              1,
              P.pos.x + Math.sin(P.yaw) * 0.9 + rnd(-0.2, 0.2),
              rnd(0.8, 1.3),
              P.pos.z + Math.cos(P.yaw) * 0.9 + rnd(-0.2, 0.2),
              W.color,
              { size: 0.3, life: 0.2 },
            );
        },
        fn() {
          sfx.gun(1);
          shake(0.25);
          missile(P.yaw, {
            v: 46,
            life: 0.7,
            n: 40,
            r: 0.5,
            size: 0.2,
            mesh: thrown('arrow', 1.5),
            pierce: 1,
            so: { heavy: 1, big: 1, kb: 8, sk: 1.5 },
          });
        },
      };
    },
  },
  {
    id: 'censer',
    name: 'Toxic Trait Flail',
    kind: 'Flail',
    floor: 1,
    grades: { str: 'C', arc: 'B' },
    status: ['poison', 22],
    color: 0x9fd86a,
    cost: { light: 12, heavy: 28 },
    icons: ['flame', 'slam'],
    moves: [
      'Red Flags: Wide arcs with a cage of burning venom',
      'Toxic Trait Cloud: A spin that leaves a poison cloud behind',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.46 * s,
        at: [0.17 * s],
        cancel: 0.32 * s,
        poise: 1,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.16 ? 0 : 1],
        k: 24,
        mv: 0.4,
        lunge: (t) => (t < 0.2 ? 4 : 0),
        fn() {
          sfx.swing();
          arc(4, 2.6, 20, { flip: c ? 1 : -1, kb: 4, life: 0.28 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.78 * s,
        at: [0.3 * s],
        poise: 1,
        arm: (t) => [Math.sin(t * 20) * 2.4, 0],
        k: 20,
        mv: 0.3,
        fn() {
          sfx.slam();
          shake(0.25);
          arc(3.8, 6.28, 22, { kb: 6, sk: 1.4, heavy: 1, life: 0.3 });
          const w = W,
            c = V(P.pos.x, 0, P.pos.z);
          let t = 0,
            tick = 0;
          spawnPoisonCloud(SC, onFloor(c), 2.8, 3);
          L.haz.push({
            end() {},
            u(dt) {
              t += dt;
              tick -= dt;
              if (Math.random() < 0.5) {
                const a = rnd(TAU),
                  r = rnd(2.6);
                puff(1, c.x + Math.sin(a) * r, 0.3, c.z + Math.cos(a) * r, w.color, {
                  size: 0.6,
                  life: 0.5,
                  spd: 0.6,
                });
              }
              if (tick <= 0) {
                tick = 0.4;
                const k = W;
                setW(w);
                for (const e of near(c.x, c.z, 2.8))
                  strike(e, 5, rnd(TAU), { kb: 0, silent: 1, sk: 1.6 });
                setW(k);
              }
              return t >= 3;
            },
          });
        },
      };
    },
  },
];

export { WEAPONS_FIRST };
