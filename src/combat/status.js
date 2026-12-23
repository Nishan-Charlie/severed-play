/* Status effects. Hits fill a hidden meter; at 100 the effect triggers and the target resists a little more next time.
   Enemies and the player share seven ailments: bleed, frost, poison, burn, disease (Rot), curse and slow. */
import { rnd, TAU } from '../core/core.js';
import { puff, sparks, ringFx, sfx } from '../effects/fx.js';
import { G, P, L, has, stat } from '../core/state.js';
import { num } from '../ui/ui.js';
import { damage, heal, burst, near } from './combat.js';
import { stun, weak } from '../enemies/enemies.js';
import { ICON } from '../icons/ailicons.js';
import { areaName } from '../world/world.js';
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
  frost: 'int',
  slow: 'int',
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
    L.timers.push({ t: 0.12, f: () => burst(e.pos.x, e.pos.z, 3, 40, STATUS.curse.color) });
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
  P.ail[k] = { bleed: 0, frost: 4, poison: 6, curse: 8, burn: 5, disease: 14, slow: 5 }[k];
  if (k === 'bleed') {
    P.hp = Math.max(1, P.hp - Math.round(P.max * 0.18));
    G.hurtFx = 1;
    sfx.hurt();
  }
  if (k === 'frost') P.sta = 0;
}
/* patches on the ground that build an ailment while you stand in them: embers, bog water, snow drifts. They show as rising motes */
const HZ = {
  'Ember Fields': { k: 'burn', p: 0.2, n: 34, c: 'burn' },
  'Burnt Chapel': { k: 'burn', p: 0.1, n: 30, c: 'burn' },
  'Mire of Lanterns': { k: 'disease', p: 0.2, n: 26, c: 'disease', k2: 'slow', n2: 50, c2: 'slow' },
  'Frost Hollow': { k: 'frost', p: 0.24, n: 14, c: 'frost' },
};
const hz = (i, j, s) => {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function hazards(dt) {
  const H = HZ[areaName()];
  if (!H || G.mode !== 'play' || P.st === 'dead') return;
  const C = 10,
    ci = Math.floor(P.pos.x / C),
    cj = Math.floor(P.pos.z / C),
    s = (G.round || 0) * 7 + 3;
  for (let i = ci - 1; i <= ci + 1; i++)
    for (let j = cj - 1; j <= cj + 1; j++) {
      if (hz(i, j, s) >= H.p) continue;
      const x = (i + 0.2 + hz(i, j, s + 1) * 0.6) * C,
        z = (j + 0.2 + hz(i, j, s + 2) * 0.6) * C,
        r = 1.3 + hz(i, j, s + 3) * 0.9,
        two = H.k2 && hz(i, j, s + 4) < 0.5,
        k = two ? H.k2 : H.k,
        col = STATUS[two ? H.c2 : H.c].color;
      if (Math.random() < dt * 7) {
        const a = rnd(TAU),
          d = Math.sqrt(Math.random()) * r;
        puff(1, x + Math.sin(a) * d, 0.15, z + Math.cos(a) * d, col, {
          up: k === 'frost' ? 0.8 : 2,
          size: 0.5,
          life: 0.7,
          power: 0.5,
        });
      }
      if (Math.hypot(P.pos.x - x, P.pos.z - z) < r && P.inv <= 0)
        afflict(k, (two ? H.n2 : H.n) * dt);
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
