/* Status effects. Hits fill a hidden meter; at 100 the effect triggers and the target resists a little more next time.
   Enemies and the player share eight ailments: bleed, frost, poison, burn, disease (Rot), shock, curse and slow. */
import { rnd, TAU, dist, yawTo } from '../core/core.js';
import { puff, sparks, cutFx, ringFx, sfx } from '../effects/fx.js';
import { G, P, L, has, stat } from '../core/state.js';
import { num } from '../ui/ui.js';
import { damage, heal, burst, near, auto } from './combat.js';
import { stun, weak } from '../enemies/enemies.js';
import { ICON } from '../icons/ailicons.js';
import { groundAilments, inside } from '../world/groundLayout.js';
const IC = (k) => `<svg viewBox="0 0 512 512" fill="currentColor">${ICON[k]}</svg>`;
export const STATUS = {
  bleed: {
    name: 'Bleed',
    color: 0xe0283c,
    css: '#ff5a68',
    text: 'A burst of damage based on the victim’s health',
  },
  frost: {
    name: 'Frostbite',
    color: 0xa8e4ff,
    css: '#a8e4ff',
    text: 'Freezes for a moment, then slows and weakens',
  },
  poison: {
    name: 'Poison',
    color: 0x9ccc3a,
    css: '#b6e04a',
    text: 'Heavy damage over seven seconds',
  },
  curse: {
    name: 'Curse',
    color: 0xa468e0,
    css: '#c89aff',
    text: 'Kills the weak outright, and softens the strong',
  },
  burn: {
    name: 'Burn',
    color: 0xff8a28,
    css: '#ffa040',
    text: 'Fire eats away at health for five seconds',
  },
  disease: {
    name: 'Rot',
    color: 0xb59a4a,
    css: '#d2b865',
    text: 'Slow damage over a long time, and healing is halved',
  },
  shock: {
    name: 'Shocked',
    color: 0xffe34a,
    css: '#ffe866',
    text: 'A jolt that stuns, then jumps to three more nearby',
  },
  slow: {
    name: 'Slowed',
    color: 0x7fb7a8,
    css: '#8fcfbf',
    text: 'Move and attack slower, from goo, webs and mud',
  },
};
/* what each ailment is, for icons and menus: css colour, game-icons.net path markup, and the stat that resists it */
const STAT = {
  bleed: 'vig',
  burn: 'vig',
  poison: 'end',
  disease: 'end',
  shock: 'end',
  frost: 'arc',
  slow: 'arc',
  curse: 'arc',
};
export const AIL = {};
for (const k in STATUS)
  AIL[k] = {
    name: STATUS[k].name,
    css: STATUS[k].css,
    icon: ICON[k],
    svg: IC(k),
    stat: STAT[k],
    text: STATUS[k].text,
  };
/* resistance, in percent, against one ailment: 3% per level above 10 in its stat (levels 11-25), diminishing after that, plus flat bonuses in P.res */
export function resistPct(k, stats) {
  const v = stats ? (stats[STAT[k]] ?? 10) : stat(STAT[k]),
    d = Math.max(0, v - 10),
    b = d <= 15 ? 3 * d : 45 + 40 * (1 - Math.exp(-(d - 15) / 25));
  return Math.min(90, b + (P.res?.[k] || 0));
}
/* ailments that enemies without an inflict of their own deal on hit (ids from the catalogue in enemies.js) */
export const INFLICT = {
  bat: ['disease', 24],
  boar: ['bleed', 24],
  bear: ['bleed', 30],
  duelist: ['bleed', 28],
  thistle: ['poison', 22],
  stalker: ['slow', 36],
  warden: ['slow', 30],
  grunt: ['disease', 26],
  spear: ['bleed', 22],
  caster: ['burn', 40],
  bomber: ['burn', 45],
  shield: ['slow', 28],
  brute: ['slow', 40],
  knight: ['burn', 30],
  witch: ['disease', 30],
};
export const inflictOf = (e) => e?.inflict || INFLICT[e?.type] || null;
export function build(e, k, n) {
  if (e.dead || e.st === 'spawn' || !STATUS[k]) return;
  if (e.vuln === k && n > 0) weak(e);
  e.bu || (e.bu = {});
  e.rs || (e.rs = {});
  const r = e.rs[k] || 1;
  e.bu[k] =
    (e.bu[k] || 0) +
    (n * (e.vuln === k ? 2 : 1) * (1 + 0.045 * (stat('arc') - 10))) /
      (r * (e.boss ? 1.8 : e.type === 'warden' || e.type === 'brute' ? 1.25 : 1));
  e.buT = 3;
  if (e.bu[k] < 100) return;
  e.bu[k] = 0;
  e.rs[k] = r * 1.3;
  trigger(e, k);
}
/** a crooked bolt of lightning from one point to another */
export function bolt(a, b, y = 1.2, color = STATUS.shock.color) {
  const d = dist(a, b),
    n = Math.max(2, Math.min(6, Math.round(d / 1.1))),
    yaw = yawTo(a, b);
  let x = a.x,
    z = a.z;
  for (let i = 1; i <= n; i++) {
    const o = i < n ? rnd(-0.45, 0.45) : 0,
      nx = a.x + ((b.x - a.x) * i) / n + Math.cos(yaw) * o,
      nz = a.z + ((b.z - a.z) * i) / n - Math.sin(yaw) * o,
      from = { x, z },
      to = { x: nx, z: nz };
    cutFx((x + nx) / 2, y, (z + nz) / 2, dist(from, to) * 1.25, color, yawTo(from, to), 0, 0.22);
    x = nx;
    z = nz;
  }
}
function trigger(e, k) {
  const { x, z } = e.pos,
    s = STATUS[k],
    h = 1.2 * e.f.s;
  e.proc = k;
  e.procT = 0.9; // proc: what last took hold, for the meter over the body
  num(x, e.pos.y + 2.7 * e.f.s, z, s.name, s.css, 28);
  if (k === 'bleed') {
    sparks(34, x, h, z, s.color, { spd: 12 });
    puff(16, x, h, z, s.color, { spd: 4, up: 3, size: 0.8, power: 0.6 });
    sfx.hit();
    sfx.cut();
    if (has('hemorrhage')) heal(6, 1);
    damage(e, 30 + (e.boss ? e.max * 0.045 : Math.min(220, e.max * 0.2)), {
      raw: 1,
      color: s.css,
      big: 1,
    });
  }
  if (k === 'frost') {
    puff(26, x, h, z, s.color, { spd: 3, up: 3, size: 1, power: 0.7 });
    ringFx(x, z, 2, s.color, 0.4);
    sfx.pick();
    e.cold = 5.5;
    e.brittle = 5.5;
    if (!e.boss) stun(e, has('deepfreeze') ? 2.1 : 1);
    damage(e, 22, { raw: 1, color: s.css, big: 1 });
  }
  if (k === 'poison') {
    puff(26, x, h, z, s.color, { spd: 3, up: 4, size: 1, power: 0.6 });
    e.pois = 7;
    e.poisN = 5 + Math.min(26, e.max * (e.boss ? 0.004 : 0.035)) * (has('rot') ? 1.6 : 1);
  }
  if (k === 'curse') {
    puff(30, x, h, z, s.color, { spd: 3, up: 6, size: 1, power: 0.7 });
    ringFx(x, z, 2.4, s.color, 0.5);
    sfx.horn();
    if (!e.boss && e.hp < e.max * (has('doom') ? 0.6 : 0.4)) {
      num(x, 3.4, z, 'Taken', '#c89aff', 30);
      damage(e, e.hp + 1, { raw: 1, fatal: 1, color: s.css, big: 1 });
    } else {
      e.hex = 7;
      damage(e, 45, { raw: 1, color: s.css, big: 1 });
    }
  }
  if (k === 'burn') {
    puff(26, x, h, z, s.color, { spd: 3, up: 4, size: 0.9, power: 0.8 });
    sfx.hit();
    e.scorch = 5;
    e.scorchN = 4 + Math.min(20, e.max * (e.boss ? 0.003 : 0.03));
  }
  if (k === 'disease') {
    puff(22, x, h, z, s.color, { spd: 2, up: 3, size: 0.9, power: 0.5 });
    e.rot = 12;
    e.rotN = 3 + Math.min(14, e.max * (e.boss ? 0.002 : 0.02));
  }
  if (k === 'shock') {
    sparks(30, x, h, z, s.color, { spd: 13 });
    puff(10, x, h, z, 0xfffbe0, { spd: 3, up: 3, size: 0.8, life: 0.25 });
    ringFx(x, z, 2, s.color, 0.3);
    sfx.pew?.();
    if (!e.boss) stun(e, 0.6);
    // it jumps on; those it reaches are hurt but do not pass it further
    const next = near(x, z, 6.5, false)
      .filter((o) => o !== e && !o.dead)
      .sort((a, b) => dist(a.pos, e.pos) - dist(b.pos, e.pos))
      .slice(0, 3);
    for (const o of next) {
      bolt(e.pos, o.pos);
      sparks(10, o.pos.x, 1.2 * o.f.s, o.pos.z, s.color, { spd: 9 });
      if (!o.boss) stun(o, 0.3);
      damage(o, 18, { raw: 1, color: s.css });
    }
    damage(e, 28 + (e.boss ? e.max * 0.02 : Math.min(60, e.max * 0.08)), {
      raw: 1,
      color: s.css,
      big: 1,
    });
  }
  if (k === 'slow') {
    puff(18, x, 0.5, z, s.color, { spd: 2, up: 1, size: 1, power: 0.5 });
    ringFx(x, z, 1.8, s.color, 0.4);
    e.slowT = 4.5;
    e.cold = Math.max(e.cold || 0, 4.5);
  }
}
export function tickStatus(e, dt) {
  if (e.procT > 0) e.procT -= dt;
  if (e.brittle > 0) e.brittle -= dt;
  if (e.hex > 0) {
    e.hex -= dt;
    if (Math.random() < dt * 9)
      puff(1, e.pos.x + rnd(-0.4, 0.4), 1.7 * e.f.s, e.pos.z, STATUS.curse.color, {
        up: 1.5,
        size: 0.5,
        life: 0.5,
        power: 0.6,
      });
  }
  if (e.pois > 0) {
    e.pois -= dt;
    e.poisT = (e.poisT || 0) + dt;
    if (e.poisT > 0.5) {
      e.poisT = 0;
      puff(3, e.pos.x, 1.2 * e.f.s, e.pos.z, STATUS.poison.color, {
        up: 2.5,
        size: 0.55,
        spread: 0.4,
        power: 0.6,
      });
      damage(e, e.poisN * 0.5, { raw: 1, color: '#b6e04a', tint: 1 });
    }
  }
  if (e.slowT > 0) e.slowT -= dt;
  if (e.scorch > 0) {
    e.scorch -= dt;
    e.scorchT = (e.scorchT || 0) + dt;
    if (Math.random() < dt * 10)
      puff(1, e.pos.x + rnd(-0.3, 0.3), 1.3 * e.f.s, e.pos.z, STATUS.burn.color, {
        up: 2.5,
        size: 0.5,
        life: 0.45,
        power: 0.7,
      });
    if (e.scorchT > 0.5) {
      e.scorchT = 0;
      damage(e, e.scorchN * 0.5, { raw: 1, color: '#ffa040', tint: 1 });
    }
  }
  if (e.rot > 0) {
    e.rot -= dt;
    e.rotT = (e.rotT || 0) + dt;
    if (Math.random() < dt * 5)
      puff(1, e.pos.x + rnd(-0.3, 0.3), 1.1 * e.f.s, e.pos.z, STATUS.disease.color, {
        up: 1.2,
        size: 0.5,
        life: 0.6,
        power: 0.5,
      });
    if (e.rotT > 0.5) {
      e.rotT = 0;
      damage(e, e.rotN * 0.5, { raw: 1, color: '#d2b865', tint: 1 });
    }
  }
  if ((e.buT -= dt) < 0 && e.bu) for (const k in e.bu) e.bu[k] = Math.max(0, e.bu[k] - 14 * dt);
}
// a cursed enemy bursts when it dies
export function cursedDeath(e) {
  if (e.hex > 0)
    L.timers.push({
      t: 0.12,
      f: () => auto(() => burst(e.pos.x, e.pos.z, 3, 40, STATUS.curse.color)),
    });
}
/* the player can suffer them too */
export function afflict(k, n) {
  if (!k || P.st === 'dead' || !STATUS[k]) return;
  P.bu[k] = (P.bu[k] || 0) + n * (1 - resistPct(k) / 100);
  P.buT = 3;
  if (P.bu[k] < 100) return;
  P.bu[k] = 0;
  P.proc = k;
  P.procT = 0.9;
  const s = STATUS[k];
  num(P.pos.x, 3, P.pos.z, s.name, s.css, 30);
  puff(24, P.pos.x, 1.1, P.pos.z, s.color, { spd: 3, up: 3, size: 0.8, power: 0.6 });
  P.ail[k] = { bleed: 0, frost: 4, poison: 6, curse: 8, burn: 5, disease: 14, shock: 0.7, slow: 5 }[
    k
  ];
  if (k === 'bleed') {
    P.hp = Math.max(1, P.hp - Math.round(P.max * 0.18));
    G.hurtFx = 1;
    sfx.hurt();
  }
  if (k === 'frost') P.sta = 0;
  if (k === 'shock') {
    P.hp = Math.max(1, P.hp - Math.round(P.max * 0.08));
    P.sta *= 0.4;
    G.hurtFx = 1;
    sfx.hurt();
  }
}
/* patches on the ground that build an ailment while you stand in them (laid per chamber by world/groundLayout.js);
   src/surface/ draws the same patches as water, mud and snow */
function hazards(dt) {
  if (G.mode !== 'play' || P.st === 'dead') return;
  for (const q of groundAilments()) {
    const dx = P.pos.x - q.x,
      dz = P.pos.z - q.z;
    if (dx * dx + dz * dz > 400) continue;
    if (Math.random() < dt * 7) {
      const a = rnd(TAU),
        d = Math.sqrt(Math.random()) * 0.85,
        c = Math.cos(q.ro),
        s = Math.sin(q.ro),
        u = Math.sin(a) * d * q.rx,
        w = Math.cos(a) * d * q.rz;
      puff(1, q.x + u * c - w * s, 0.15, q.z + u * s + w * c, STATUS[q.ail].color, {
        up: q.ail === 'frost' ? 0.8 : 2,
        size: 0.5,
        life: 0.7,
        power: 0.5,
      });
    }
    if (P.inv <= 0 && inside(q, P.pos.x, P.pos.z)) afflict(q.ail, q.rate * dt);
  }
}
export function tickPlayer(dt) {
  hazards(dt);
  if (P.procT > 0) P.procT -= dt;
  if ((P.buT -= dt) < 0) for (const k in P.bu) P.bu[k] = Math.max(0, P.bu[k] - 22 * dt);
  for (const k in P.ail) if (P.ail[k] > 0) P.ail[k] -= dt;
  if (P.ail.poison > 0) {
    P.hp = Math.max(1, P.hp - 2.6 * dt);
    if (Math.random() < dt * 8)
      puff(1, P.pos.x, 1.2, P.pos.z, STATUS.poison.color, { up: 2, size: 0.4, power: 0.6 });
  }
  if (P.ail.frost > 0 && Math.random() < dt * 8)
    puff(1, P.pos.x, 1, P.pos.z, STATUS.frost.color, { size: 0.4, power: 0.6 });
  if (P.ail.burn > 0) {
    P.hp = Math.max(1, P.hp - 3 * dt);
    if (Math.random() < dt * 10)
      puff(1, P.pos.x + rnd(-0.3, 0.3), 1.3, P.pos.z, STATUS.burn.color, {
        up: 2.5,
        size: 0.45,
        life: 0.45,
        power: 0.7,
      });
  }
  if (P.ail.disease > 0) {
    P.hp = Math.max(1, P.hp - 1.1 * dt);
    if (Math.random() < dt * 5)
      puff(1, P.pos.x + rnd(-0.3, 0.3), 1.1, P.pos.z, STATUS.disease.color, {
        up: 1.2,
        size: 0.45,
        life: 0.6,
        power: 0.5,
      });
  }
  if (P.ail.slow > 0 && Math.random() < dt * 5)
    puff(1, P.pos.x + rnd(-0.4, 0.4), 0.3, P.pos.z, STATUS.slow.color, {
      up: 0.6,
      size: 0.5,
      power: 0.5,
    });
}
