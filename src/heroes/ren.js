// Ren: cuts leave marks, sheathing detonates them
import { rnd, TAU, dist, yawTo, TEAL } from '../core/core.js';
import { SW } from '../animation/models.js';
import { puff, sparks, arcFx, cutFx, lanceFx, ringFx, sfx } from '../effects/fx.js';
import { P, L, has, later, shake, hitstop, slowmo } from '../core/state.js';
import {
  hit,
  damage,
  sweep,
  foes,
  near,
  shoot,
  thrown,
  bolt,
  flash,
  heal,
} from '../combat/combat.js';
import { blast, props, breakProp, mow, los } from '../world/world.js';
import { num } from '../ui/ui.js';
import { shotMesh } from '../animation/projectiles.js';
import { stun } from '../enemies/enemies.js';
import { dev } from '../core/dev.js';
import { REN } from './renTune.js';
import { FLOW, flowing } from '../player/flow.js';
export function wound(e, n, m, dir, o) {
  if (hit(e, n, dir, o) && !e.dead)
    e.marks = Math.min(e.boss ? 26 : 14, (e.marks || 0) + m * (has('hunger') ? 2 : 1));
}
export function detonate() {
  const list = foes().filter((e) => e.marks > 0);
  if (!list.length) return;
  let total = 0;
  const add = new Map();
  sfx.boom(list.length + 2);
  shake(0.3 + Math.min(0.5, list.length * 0.1));
  hitstop(0.08);
  for (const e of list) {
    const n = e.marks;
    total += n;
    e.marks = 0;
    const { x, z } = e.pos,
      h = e.boss ? 2 : 1.2;
    for (let i = 0; i < Math.min(14, n + 2); i++)
      cutFx(
        x + rnd(-0.5, 0.5),
        h + rnd(-0.6, 0.6),
        z + rnd(-0.5, 0.5),
        rnd(2.4, 4.4) * (e.boss ? 1.4 : 1),
        i % 3 ? TEAL : 0xffffff,
        rnd(TAU),
        rnd(-1, 1),
        0.3,
        i * 0.018,
      );
    sparks(16 + n * 4, x, h, z, TEAL, { spd: 14 });
    puff(8 + n * 2, x, h, z, TEAL, { spd: 4, up: 3, size: 0.9, power: 0.8 });
    flash(x, h + 0.6, z, TEAL, 60 + n * 12);
    ringFx(x, z, 1.6 + n * 0.18, TEAL, 0.4);
    blast(x, z, 3, 6 + n * 0.6);
    mow(x, z, 2);
    if (has('spread')) for (const o of near(x, z, 4.5)) if (o !== e) add.set(o, 2);
    if (has('storm') && n >= 6)
      for (const o of near(x, z, 9)
        .filter((o) => o !== e)
        .slice(0, 3)) {
        bolt(e.pos, o.pos);
        damage(o, 34, { big: 1 });
      }
    if (has('grave') && has('frost')) {
      puff(40, x, 1, z, 0xdff4ff, { spd: 7, up: 3, size: 1.6, power: 0.5 });
      for (const o of near(x, z, 4)) if (o !== e) damage(o, n * 5, { big: 1 });
    }
    damage(e, REN.burstDmg * n * (1 + 0.06 * (n - 1)), { big: 1 });
  }
  for (const [o, n] of add) if (!o.dead) o.marks = (o.marks || 0) + n;
  if (has('thirst')) heal(total * 0.8);
  if (total >= 8) slowmo(0.3, 0.22);
}
export default {
  id: 'ren',
  name: 'Ren',
  title: 'the Severed',
  weapon: 'Katana',
  hp: 100,
  spd: 6.8,
  level: 'Balanced',
  color: TEAL,
  story:
    'His cuts are too fine to feel. You find out later, usually while sitting down. He has never once said "you\'re welcome."',
  slots: {
    light: ['slash', 'Quick cut', 'Three fast cuts. Each one leaves a mark.'],
    heavy: ['dash', 'Passing cut', 'Dash through enemies, marking all of them.'],
    special: ['sheath', 'Sheathe', 'Every mark bursts at once. Get hit and they are lost.'],
    throw: [
      'kunai',
      'Chain kunai',
      'Hooks an enemy, marks it and drags it to you. Heavy foes pull you to them.',
    ],
  },
  stats: { vig: 10, end: 12, str: 9, dex: 14, arc: 11 },
  grades: { dex: 'B', arc: 'D' },
  cost: { light: 11, heavy: 26, special: 0 },
  badge: { special: () => foes().reduce((s, e) => s + (e.marks || 0), 0) },
  weaponHit(e) {
    if (!e.dead) e.marks = Math.min(e.boss ? 26 : 14, (e.marks || 0) + 1);
  },
  parry(e) {
    if (e) wound(e, 2, 2, P.yaw, { pierceGuard: 1 });
    detonate();
  },
  perfect(e) {
    if (has('ghost') && e && e.f && !e.dead)
      wound(e, 4, 4, yawTo(P.pos, e.pos), { pierceGuard: 1 });
  },
  struck() {
    if (P.st === 'special' && !has('still')) {
      let l = 0;
      for (const e of L.enemies) {
        l += e.marks || 0;
        e.marks = 0;
      }
      if (l) num(P.pos.x, 3, P.pos.z, 'Marks lost', '#ff7a5a', 24);
    }
  },
  slow: (e) => (has('frost') && e.marks ? 1 - Math.min(0.35, 0.08 + e.marks * 0.03) : 1),
  foeTick(e, dt) {
    if (has('grave') && e.marks && (e.burn = (e.burn || 0) + dt) > 0.5) {
      e.burn = 0;
      puff(3, e.pos.x, 1, e.pos.z, 0xff7a30, { up: 3, size: 0.6, spread: 0.4 });
      damage(e, e.marks * 1.3);
    }
  },
  rollTick() {
    if (has('wake'))
      for (const e of foes())
        if (!P.hits.has(e) && dist(e.pos, P.pos) < e.r + 0.9) {
          P.hits.add(e);
          wound(e, 3, 1, P.yaw);
        }
  },
  light() {
    P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
    P.comboT = 0.75;
    const c = P.combo,
      last = c === 2,
      s = last ? SW.v : SW[c ? 'b' : 'h'];
    sfx.cut();
    return {
      dur: last ? REN.endTime : REN.cutTime,
      at: [REN.cutHit],
      cancel: last && flowing() ? FLOW.third : REN.cutCancel,
      arm: (t) => s[t < REN.cutHit ? 0 : 1],
      k: 38,
      mv: 0.25,
      lunge: (t) => (t < REN.cutHit + 0.06 ? REN.cutLunge : 1),
      fn() {
        const r = last ? REN.endReach : REN.cutReach,
          a = last ? REN.endArc : REN.cutArc,
          // facing left, a tilt that rises to the right lies along the camera's line of sight: mirror the finisher
          side = Math.sin(P.yaw) < 0 ? -1 : 1;
        arcFx(P.pos.x, last ? 1.9 : 1.1, P.pos.z, P.yaw, r, a, TEAL, {
          flip: c === 1 ? 1 : last ? -side : -1,
          // a thin cut falling one way, an inked one rising the other, then a steep heavy stroke
          tilt: last ? 0.7 * side : c ? 0.38 : -0.32,
          look: last ? 'reaper' : c ? 'brush' : 'razor',
          life: last ? 0.32 : 0.24,
          follow: P.pos,
        });
        sweep({ shape: 'arc', r, a }, P.yaw, (e) =>
          wound(e, last ? REN.endDmg : REN.cutDmg, last ? 2 : 1, P.yaw),
        );
        if (last && has('echo'))
          later(0.45, () => {
            arcFx(P.pos.x, 1.4, P.pos.z, P.yaw, 3.8, 2.2, 0xc9fff8, {
              tilt: Math.sin(P.yaw) < 0 ? -0.85 : 0.85, // mirrored for the same reason
              look: 'brush',
              follow: P.pos,
            });
            sfx.cut();
            sweep({ shape: 'arc', r: 3.8, a: 2.2 }, P.yaw, (e) => wound(e, 6, 2, P.yaw));
          });
        if (last && has('crescent'))
          shoot({
            x: P.pos.x,
            z: P.pos.z,
            yaw: P.yaw,
            v: 19,
            life: 0.65,
            r: 1.2,
            dmg: 5,
            color: TEAL,
            mesh: shotMesh('windblade', 1.2),
            pierce: 1,
            hit: (e, ok) => {
              if (ok) e.marks = Math.min(14, (e.marks || 0) + 1);
            },
          });
      },
    };
  },
  heavy() {
    const D = REN.dashTime * (has('shadow') ? 1.45 : 1),
      T0 = REN.dashWind,
      y = P.yaw;
    let from;
    return {
      dur: T0 + 0.2 + D,
      at: [T0, T0 + D],
      arm: (t) => SW.h[t < T0 ? 0 : 1],
      k: 40,
      lean: 0.5,
      thru: 1,
      mv: 0,
      lunge: (t) => (t > T0 && t < T0 + D ? REN.dashSpeed : 0),
      fn(i) {
        if (!i) {
          sfx.dash();
          from = P.pos.clone();
          P.inv = Math.max(P.inv, D);
          shake(0.15);
        } else {
          lanceFx(
            (from.x + P.pos.x) / 2,
            1.05,
            (from.z + P.pos.z) / 2,
            y,
            dist(from, P.pos) + 0.5,
            TEAL,
            { width: 1.7, life: 0.36, dash: true },
          );
        }
      },
      step() {
        if (P.t < T0 || P.t > T0 + D) return;
        dev.shape?.({ shape: 'circle', r: REN.dashReach }, P.pos.x, P.pos.z, 0, 'hero');
        puff(3, P.pos.x, 1, P.pos.z, TEAL, { spd: 0.6, size: 0.8, life: 0.4, spread: 0.4 });
        mow(P.pos.x, P.pos.z, 1);
        for (const e of foes())
          if (!P.hits.has(e) && dist(e.pos, P.pos) < e.r + REN.dashReach && los(P.pos, e.pos)) {
            P.hits.add(e);
            wound(e, REN.dashDmg, has('shadow') ? 3 : 2, y, { heavy: 1 });
            lanceFx(e.pos.x, 1.2, e.pos.z, y + rnd(-0.5, 0.5), 3.4, TEAL, {
              width: 0.8,
              tilt: rnd(-0.5, 0.5),
              dash: true,
            });
            hitstop(0.03);
          }
        for (const q of [...props]) if (!q.pillar && dist(q, P.pos) < 1.1) breakProp(q, P.dir);
      },
    };
  },
  special() {
    const D = REN.burstTime * (has('quick') ? 0.6 : 1);
    sfx.click();
    if (has('pull'))
      for (const e of foes())
        if (e.marks && !e.boss) {
          const y = yawTo(e.pos, P.pos),
            d = dist(e.pos, P.pos);
          e.kn.set(Math.sin(y) * Math.min(26, d * 5), 0, Math.cos(y) * Math.min(26, d * 5));
        }
    return {
      dur: D + 0.05,
      at: [D],
      arm: () => [-1.4, 0.7],
      armB: () => [0.5, 0.9],
      k: 12,
      crouch: 0.88,
      mv: 0,
      step() {
        if (Math.random() < 0.6) {
          const a = rnd(TAU);
          puff(1, P.pos.x + Math.sin(a) * 1.6, rnd(0.3, 1.6), P.pos.z + Math.cos(a) * 1.6, TEAL, {
            spd: 0.2,
            size: 0.45,
            life: 0.35,
          });
        }
        P.fig.wm.emissive.set(TEAL).multiplyScalar((P.t / D) * 1.2);
      },
      fn() {
        sfx.click();
        flash(P.pos.x, 1.5, P.pos.z, TEAL, 40);
        detonate();
      },
      end() {
        P.fig.wm.emissive.set(0);
      },
    };
  },
  throw() {
    sfx.dash();
    return {
      dur: 0.3,
      at: [0.07],
      cancel: 0.2,
      arm: (t) => [t < 0.07 ? 0.9 : -0.2, 0],
      k: 36,
      mv: 0.5,
      fn() {
        const from = P.pos.clone();
        shoot({
          x: from.x,
          z: from.z,
          yaw: P.yaw,
          v: REN.kunaiSpeed,
          life: REN.kunaiLife,
          dmg: REN.kunaiDmg,
          r: 0.4,
          color: TEAL,
          mesh: thrown('kunai', 1.3),
          opts: { kb: 0 },
          end: (q) =>
            cutFx(
              (q.x + P.pos.x) / 2,
              1,
              (q.z + P.pos.z) / 2,
              dist(q, P.pos),
              0xd9e8ec,
              yawTo(P.pos, q),
              0,
              0.3,
            ),
          hit(e, ok) {
            if (!ok) return;
            const y = yawTo(e.pos, P.pos),
              d = dist(e.pos, P.pos);
            sfx.parry(0.35);
            if (!e.dead) e.marks = Math.min(e.boss ? 26 : 14, (e.marks || 0) + 2);
            if (e.boss || e.mass > 1) {
              const f = Math.min(34, d * 6);
              P.kn.set(-Math.sin(y) * f, 0, -Math.cos(y) * f);
              P.inv = Math.max(P.inv, 0.25);
            } else {
              const f = Math.min(40, Math.max(0, d - 1.6) * 7);
              stun(e, 0.7);
              e.kn.set(Math.sin(y) * f, 0, Math.cos(y) * f);
            }
          },
        });
      },
    };
  },
  upgrades: [
    ['echo', 'Echo cut', 'common', 1, 'Your third cut repeats itself a moment later.'],
    [
      'crescent',
      'Crescent',
      'rare',
      1,
      'Every third cut releases a travelling blade that marks what it crosses.',
    ],
    [
      'spread',
      'Spreading wound',
      'common',
      1,
      'Detonating an enemy places two marks on everything near it.',
    ],
    [
      'shadow',
      'Long shadow',
      'common',
      1,
      'Passing cut travels 45% further and leaves one more mark.',
    ],
    ['grave', 'Grave fire', 'rare', 1, 'Marks burn, dealing damage until they detonate.'],
    ['frost', 'Winter edge', 'common', 1, 'Marked enemies are up to 35% slower.'],
    [
      'storm',
      'Storm sheathe',
      'rare',
      1,
      'Detonating six or more marks throws lightning at three others.',
    ],
    [
      'still',
      'Still mind',
      'common',
      1,
      'Being struck while sheathing no longer loses your marks.',
    ],
    [
      'ghost',
      'Ghost step',
      'rare',
      1,
      'Rolling through an attack places four marks on whoever threw it.',
    ],
    ['thirst', 'Thirst', 'common', 1, 'Detonations heal you a little for every mark spent.'],
    ['wake', 'Blade wake', 'common', 1, 'Rolling through an enemy marks it.'],
    ['quick', 'Quick draw', 'common', 1, 'Sheathing is 40% faster.'],
    ['pull', 'Undertow', 'rare', 1, 'Sheathing drags marked enemies toward you.'],
    [
      'hunger',
      'Hungry blade',
      'cursed',
      1,
      'Cuts leave twice as many marks. You can no longer use flasks.',
    ],
  ],
};
