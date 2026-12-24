// The Draugr King. He grows with every blow that lands on the hero, and never otherwise: a roll, a jump or a parry leaves him hungry,
// and a parried axe costs him a size. Bigger he reaches further and hits harder, and moves slower.
// The Barrow Door (first), Grave Axe (two cuts, gold), Barrow Stomp (blue), Dead Man's Grip (red), Frost Breath (red, leaves ice),
// Cairn Toss (red). Ice carries his feet away too, if he swings on it. At half health he drinks the cold out of the hall and puts his
// head through the roof: from then on he is always growing, daylight makes him small, and his own heavy blows let more of it in.
import { V, rnd, dist, yawTo, angd } from '../../core/core.js';
import { random } from '../../core/random.js';
import { puff, sparks, ringFx, sfx } from '../../effects/fx.js';
import { G, P, L, shake } from '../../core/state.js';
import { bus } from '../../core/events.js';
import { iceAt, bounds, arenaNow } from '../../world/stage.js';
import { layIce } from '../../world/ice.js';
import { piece } from '../../world/arenas/index.js';
import { hurt } from '../../player/player.js';
import { num, banner } from '../../ui/ui.js';
import { puppet, pointOf } from '../../animation/puppet.js';
import { DRAUGR } from '../../animation/clips/draugr.js';
import { ATK, TYPES } from '../foeData.js';
import { MOVE } from '../slimeWraith.js';
import { D } from '../foeAttacks.js';
import { begin, stun, untele } from '../foeBrain.js';
import { warn, kill, heavyAt, crash, jumping, drive } from './mythic.js';

const v = V(),
  FROST = 0xbfeaff,
  TOP = 4;
Object.assign(ATK, {
  gopen: {
    shape: 'arc',
    r: 3.7,
    a: 2.7,
    wind: 1.35,
    rec: 1.1,
    dmg: 12,
    sw: 'h',
    near: 3.7,
    step: 2.2,
    kn: 9,
    nolist: 1,
  },
  gaxe1: {
    shape: 'arc',
    r: 3.7,
    a: 2.5,
    wind: 1.05,
    rec: 0.02,
    dmg: 18,
    sw: 'h',
    near: 3.7,
    step: 2.6,
    kn: 10,
    next: 'gaxe2',
    nolist: 1,
  },
  gaxe2: {
    shape: 'arc',
    r: 3.9,
    a: 2.9,
    wind: 0.62,
    rec: 1.45,
    dmg: 21,
    sw: 'b',
    near: 3.9,
    step: 3,
    kn: 15,
    nolist: 1,
  },
  gstomp: {
    shape: 'circle',
    r: 3.4,
    jump: 1,
    wind: 1.15,
    rec: 1.55,
    dmg: 16,
    sw: 'c',
    near: 5,
    np: 1,
    x: 'gstomp',
    cdn: 5,
    nolist: 1,
  },
  ggrip: {
    shape: 'line',
    len: 4.4,
    w: 1.9,
    wind: 1.5,
    rec: 1.55,
    dmg: 20,
    sw: 'c',
    near: 5,
    np: 1,
    x: 'ggrip',
    cdn: 8,
    nolist: 1,
  },
  gbreath: {
    shape: 'line',
    len: 15,
    w: 2.6,
    wind: 1.3,
    rec: 0.75,
    dmg: 15,
    sw: 'c',
    near: 16,
    min: 3,
    np: 1,
    x: 'gbreath',
    cdn: 9,
    nolist: 1,
  },
  gtoss: {
    kind: 'toss',
    wind: 1.75,
    rec: 1.25,
    dmg: 24,
    sw: 'c',
    near: 17,
    min: 5,
    np: 1,
    x: 'gtoss',
    cdn: 7,
    nolist: 1,
  },
});
// the clip each attack plays
const CLIP = {
  gopen: 'door',
  gaxe1: 'axe1',
  gaxe2: 'axe2',
  gstomp: 'stomp',
  ggrip: 'grip',
  gbreath: 'breath',
  gtoss: 'toss',
};
for (const [a, c] of Object.entries(CLIP)) DRAUGR.clips[a] = DRAUGR.clips[c];
// what grows with him: reach at his smallest, and how much of his growth it follows
const REACH = {
    gopen: ['r', 1],
    gaxe1: ['r', 0.9],
    gaxe2: ['r', 0.9],
    gstomp: ['r', 1.35],
    ggrip: ['len', 0.8],
    gbreath: ['w', 0.7],
  },
  BASE = Object.fromEntries(Object.entries(REACH).map(([n, [k]]) => [n, ATK[n][k]]));

/* ── his size ── */
const sizeOf = (g) => 1 + g * 0.17;
export function grow(e, n, word) {
  const was = e.grow,
    g = Math.max(0, Math.min(TOP, was + n));
  if (g === was) return false;
  e.grow = g;
  const k = sizeOf(g);
  for (const [a, [key, f]] of Object.entries(REACH)) {
    ATK[a][key] = BASE[a] * (1 + (k - 1) * f);
    if (ATK[a].near < 9) ATK[a].near = ATK[a][key];
  }
  e.sp = 1 / Math.sqrt(k); // heavier: every move takes longer
  e.dmgX = e.dmg0 * (1 + g * 0.09);
  e.r = TYPES.draugr.r * (1 + (k - 1) * 0.6);
  const y = 1.3 * e.f.s;
  if (n > 0) {
    sfx.roll();
    shake(0.25);
    puff(26, e.pos.x, y, e.pos.z, FROST, {
      spd: 3,
      up: 1.5,
      size: 0.7,
      life: 0.7,
      power: 0.6,
      spread: 0.8,
    });
  } else {
    sfx.break();
    sparks(22, e.pos.x, y, e.pos.z, FROST, { spd: 8, up: 3 });
    puff(18, e.pos.x, y, e.pos.z, 0xe8f6fb, {
      spd: 5,
      up: 2,
      size: 0.35,
      life: 0.8,
      grav: 12,
      spread: 0.7,
    });
  }
  if (word) num(e.pos.x, 2.6 * e.f.s, e.pos.z, word, n > 0 ? '#9fe0ff' : '#ffe9a8', 28);
  return true;
}
// the figure follows his size over a third of a second
function swell(e, dt) {
  const f = e.f,
    k = sizeOf(e.grow);
  e.sz += (k - e.sz) * Math.min(1, dt * 7);
  f.big = Math.min(1, (e.sz - 1) / (sizeOf(TOP) - 1));
  f.s = f.s0 * e.sz;
  if (e.st !== 'spawn') f.g.scale.setScalar(f.s);
}

/* ── the roof ── */
const spots = () => arenaNow()?.set?.spots || [];
const rocks = [];
let held = null; // the stone over his head, if any: a run can end while he holds it
// a piece of the roof: a shadow under it, then the stone, which breaks where it lands
function rock(e, x, z, delay, dmg, r = 1.25) {
  const T = warn({ shape: 'circle', r }, x, z, 0, 0),
    m = rocks.pop() || e.f.B.axe.m.clone(false),
    g = piece('roofstone');
  if (!g) return kill(T);
  m.geometry = g;
  m.material = e.f.B.axe.m.material;
  m.scale.setScalar(r * 0.85);
  m.visible = false;
  e.f.g.parent.add(m);
  const w = 0.95 + delay;
  let t = 0;
  L.haz.push({
    end() {
      kill(T);
      m.removeFromParent();
      rocks.push(m);
    },
    u(dt) {
      t += dt;
      T.material.uniforms.p.value = Math.max(0, (t - delay) / 0.95);
      const k = (w - t) / 0.42;
      m.visible = k < 1;
      m.position.set(x, 0.4 + 14 * Math.max(0, k) ** 1.4, z);
      m.rotation.set(t * 3, t * 2, 0);
      if (t < w) return false;
      sfx.slam();
      shake(0.3);
      puff(16, x, 0.3, z, 0x8d979f, { spd: 5, up: 3, size: 0.8, life: 0.6, grav: 8, power: 0.5 });
      puff(8, x, 0.4, z, 0xe8f2f6, { spd: 4, up: 4, size: 0.3, life: 0.7, grav: 12 });
      if (P.st !== 'dead' && dist({ x, z }, P.pos) < r + 0.2) hurt(dmg, null, 0, 8);
      return true;
    },
  });
}
/** the next hole: daylight, and what fell to make it */
function breach(e, first) {
  const s = first ? spots()[0] : spots().find((q) => !q.on && !(q.rest > G.t) && !q.used);
  if (!s) return;
  s.used = true;
  s.on = true;
  shake(0.7);
  sfx.boom?.(2);
  for (let i = 0; i < 4; i++) {
    const a = rnd(Math.PI * 2),
      d = i ? rnd(1.4, 3.2) : 0;
    const x = s.x + Math.sin(a) * d,
      z = s.z + Math.cos(a) * d;
    if (bounds()?.depth(x, z) > 0.6) rock(e, x, z, i * 0.13, D(e, 10), rnd(0.9, 1.35));
  }
}
const lit = (e) => spots().find((s) => s.on && dist(s, e.pos) < s.r + 0.35);
function daylight(e, dt) {
  const s = lit(e);
  for (const q of spots())
    if (q.used && !q.on && q.rest && q.rest < G.t) {
      q.rest = 0;
      q.on = true;
    }
  if (s) {
    e.cold = 0;
    e.dayT = (e.dayT || 0) + dt;
    if (Math.random() < dt * 34) {
      pointOf(e.f, 'chest', [rnd(-0.4, 0.4), rnd(0, 0.5), 0.1], v);
      puff(1, v.x, v.y, v.z, 0xffffff, { spd: 0.7, up: 2.2, size: 0.45, life: 0.7, power: 0.6 });
    }
    if (e.dayT > 0.62) {
      e.dayT = 0;
      if (!grow(e, -1, 'Shrinks') && ['idle', 'act', 'wind'].includes(e.st)) {
        // nothing left of him to melt: he goes down on one knee, and that hole clouds over
        s.on = false;
        s.rest = G.t + 14;
        stun(e, 6.4);
        num(e.pos.x, 3, e.pos.z, 'Only a man', '#ffe9a8', 32);
        sfx.toll?.();
      }
    }
  } else {
    e.dayT = 0;
    // out of the light the cold comes back to him
    if (e.st !== 'stun' && (e.coldT = (e.coldT || 0) + dt) > 4.2) {
      e.coldT = 0;
      grow(e, 1);
    }
  }
}

/* ── the moves ── */
const front = (e, d) => [e.pos.x + Math.sin(e.yaw) * d, e.pos.z + Math.cos(e.yaw) * d];
// how far the breath runs before something heavy stops it
function clear(e, len) {
  for (let d = 1.5; d < len; d += 0.5) {
    const [x, z] = front(e, d);
    if (heavyAt(x, z, -0.1) || (bounds() && bounds().depth(x, z) < 0)) return d;
  }
  return len;
}
Object.assign(MOVE, {
  // a ring of ice that runs out from his foot
  gstomp: {
    hit(e, a) {
      const { x, z } = e.pos,
        R = a.r;
      sfx.slam();
      sfx.boom?.(2);
      shake(0.5 + e.grow * 0.12);
      ringFx(x, z, R, FROST, 0.45, 3);
      if (e.rage) L.timers.push({ t: 0.25, f: () => !e.dead && breach(e) });
      let r = 0.4,
        hit = false;
      L.haz.push({
        end() {},
        u(dt) {
          const n = Math.ceil(r * 3);
          r += 11 * dt;
          for (let i = 0; i < n; i++) {
            if (Math.random() > 0.55) continue;
            const b = (i / n) * Math.PI * 2 + rnd(0.3);
            puff(1, x + Math.sin(b) * r, 0.2, z + Math.cos(b) * r, i & 1 ? FROST : 0xf2fbff, {
              spd: 0.5,
              up: 5,
              size: 0.55,
              life: 0.4,
              grav: 14,
              power: 0.7,
            });
          }
          if (!hit && P.st !== 'dead' && Math.abs(dist({ x, z }, P.pos) - r) < 0.65 && !jumping()) {
            hit = true;
            hurt(D(e, a.dmg), e, 0, 9);
          }
          return r > R;
        },
      });
      return true;
    },
  },
  // the hand goes out; whoever it closes on feeds him twice
  ggrip: {
    init(e) {
      e.gt = 0;
      sfx.dash();
    },
    run(e, dt, out) {
      e.gt += dt;
      if (e.gt < 0.14) {
        out.x = Math.sin(e.yaw) * 9;
        out.z = Math.cos(e.yaw) * 9;
      }
      const a = e.atk;
      if (!e.hitP && e.gt > 0.05 && P.st !== 'dead') {
        const dx = P.pos.x - e.pos.x,
          dz = P.pos.z - e.pos.z,
          al = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw),
          of = Math.abs(dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw));
        if (al > -0.3 && al < a.len && of < a.w / 2 + 0.2) {
          e.hitP = true;
          e.landed = 0;
          hurt(D(e, a.dmg), e, 0, -5);
          if (e.landed) {
            const h = Math.round(e.max * 0.025);
            e.landed = 0;
            e.hp = Math.min(e.max, e.hp + h);
            grow(e, 2, 'Drinks');
            for (let i = 0; i < 16; i++) {
              const u = i / 16;
              puff(
                1,
                P.pos.x + (e.pos.x - P.pos.x) * u,
                1.2 + u * 0.7,
                P.pos.z + (e.pos.z - P.pos.z) * u,
                0xff6a6a,
                { spd: 0.3, up: 0.6, size: 0.34, life: 0.6, power: 0.8 },
              );
            }
          }
        }
      }
      return e.gt > 0.3;
    },
  },
  // a wall of cold down the length of the hall. It stops at a standing stone, and leaves ice behind it
  gbreath: {
    init(e, a) {
      const len = clear(e, a.len);
      e.br = { t: 0, d: 1, len, x: e.pos.x, z: e.pos.z, next: 2.2, hit: 0 };
      sfx.roll();
      sfx.slide();
      shake(0.3);
    },
    run(e, dt) {
      const b = e.br,
        a = e.atk,
        w = a.w / 2,
        sx = Math.sin(e.yaw),
        cz = Math.cos(e.yaw);
      b.t += dt;
      b.d = Math.min(b.len, b.d + 21 * dt);
      pointOf(e.f, 'jaw', [0, 0, 0.15], v);
      for (let i = 0; i < 7; i++) {
        const u = Math.random() * b.d,
          o = rnd(-w, w) * Math.min(1, 0.25 + u / 5),
          y = Math.max(0.3, v.y * (1 - u / 3.4) + 0.5);
        puff(1, b.x + sx * u + cz * o, y, b.z + cz * u - sx * o, i % 3 ? 0xe9f8ff : FROST, {
          spd: 1.2,
          up: 0.7,
          size: 0.75,
          life: 0.4,
          power: 0.55,
        });
      }
      while (b.next < b.d) {
        const o = rnd(-0.35, 0.35);
        layIce(b.x + sx * b.next + cz * o, b.z + cz * b.next - sx * o, w * rnd(0.95, 1.15), 6.5);
        b.next += w * 1.05;
      }
      if (!b.hit && P.st !== 'dead') {
        const dx = P.pos.x - b.x,
          dz = P.pos.z - b.z,
          al = dx * sx + dz * cz;
        if (al > 0.2 && al < b.d + 0.3 && Math.abs(dx * cz - dz * sx) < w + 0.15) {
          b.hit = 1;
          e.inflict = ['frost', 60];
          hurt(D(e, a.dmg), e, 0, 6);
          e.inflict = null;
        }
      }
      return b.t > 0.8;
    },
  },
  // up out of the floor, held over his head, and thrown at where the hero was when it left his hands
  gtoss: {
    hit(e, a) {
      const m = e.stone,
        to = e.aim || { x: P.pos.x, z: P.pos.z },
        r = 2.1 + e.grow * 0.2;
      e.stone = null;
      sfx.swing();
      if (!m) return true;
      const from = m.position.clone();
      let t = 0;
      L.haz.push({
        end: () => m.removeFromParent(),
        u(dt) {
          t += dt / 0.36;
          const k = Math.min(1, t);
          m.position.set(
            from.x + (to.x - from.x) * k,
            from.y * (1 - k) + Math.sin(k * Math.PI) * 1.1 + 0.4 * k,
            from.z + (to.z - from.z) * k,
          );
          m.rotation.x += dt * 9;
          const h = k < 1 && k > 0.2 && heavyAt(m.position.x, m.position.z, 0.2);
          if (h && m.position.y < 2.6) crash(h);
          else if (k < 1) return false;
          const { x, z } = m.position;
          sfx.slam();
          sfx.boom?.(2);
          shake(0.7);
          ringFx(x, z, r, 0xc5d5de, 0.35, 3);
          puff(34, x, 0.4, z, 0x7f8990, {
            spd: 8,
            up: 5,
            size: 1,
            life: 0.8,
            grav: 10,
            power: 0.5,
          });
          sparks(14, x, 0.6, z, FROST, { spd: 9, up: 4 });
          if (P.st !== 'dead' && dist({ x, z }, P.pos) < r + 0.2) hurt(D(e, a.dmg), e, 0, 14);
          if (e.rage && !e.dead) breach(e);
          return true;
        },
      });
      return true;
    },
  },
});
// the block follows his hands until it is thrown, and drops if he is stopped
function carry(e) {
  if (!e.stone) return;
  const f = e.f,
    m = e.stone;
  if (e.an !== 'gtoss' || e.st !== 'wind' || e.dead) {
    puff(16, m.position.x, 0.5, m.position.z, 0x7f8990, {
      spd: 4,
      up: 2,
      size: 0.8,
      life: 0.6,
      grav: 9,
      power: 0.5,
    });
    m.removeFromParent();
    e.stone = null;
    return;
  }
  pointOf(f, 'handL', [0, -0.1, 0], v);
  m.position.copy(v);
  pointOf(f, 'handR', [0, -0.1, 0], v);
  m.position.add(v).multiplyScalar(0.5);
  m.position.y += 0.34 * f.s * Math.min(1, (e.wq - 0.4) * 6);
  m.scale.setScalar(0.95 * f.s);
}
function onEvent(f, name, a, c) {
  const e = f.owner;
  if (!e || e.dead) return;
  if (name === 'step') {
    if (e.grow > 1) shake(0.03 * e.grow);
    if (e.grow > 1) sfx.step?.();
    puff(3 + e.grow, e.pos.x, 0.08, e.pos.z, 0xdfe9ee, {
      spd: 1.2,
      up: 0.8,
      size: 0.5,
      life: 0.4,
      power: 0.4,
    });
  } else if (name === 'crack') {
    // five fingers, five cracks. The fifth is the one to count
    pointOf(f, 'handL', [0, -0.12, 0.05], v);
    sparks(5, v.x, v.y, v.z, 0xff8a7a, { spd: 3 });
    sfx.click?.();
    sfx.hit?.();
    ringFx(e.pos.x, e.pos.z, 0.8 + 0.35 * Math.round((c?.q || 0) * 6), 0xff6a5a, 0.18, 1.5);
  } else if (name === 'dig') {
    const [x, z] = front(e, 0.7 * f.s);
    sfx.slam();
    puff(18, x, 0.2, z, 0x6d767d, { spd: 4, up: 3, size: 0.8, life: 0.5, grav: 9 });
  } else if (name === 'lift') {
    const g = piece('roofstone');
    if (!g || e.stone) return;
    const m = f.B.axe.m.clone(false);
    m.geometry = g;
    f.g.parent.add(m);
    e.stone = held = m;
    carry(e);
    sfx.slam();
    shake(0.3);
  }
}
DRAUGR.on = onEvent;

/* what he does next. Close, the axe; far, the cold or a stone; and never the same thing twice running */
function choose(e) {
  const d = dist(e.pos, P.pos),
    l = [];
  const w = (n, k) => {
    const a = ATK[n];
    if (n !== e.last && !(a.cdn && G.t < (e.cdT?.[n] || 0)) && d < a.near + 1 && d > (a.min || 0))
      l.push([n, k]);
  };
  w('gaxe1', 2.4);
  w('gstomp', e.rage ? 1.9 : 1.3);
  w('ggrip', 1);
  w('gbreath', d > 6 ? 1.8 : 0.5);
  w('gtoss', e.rage ? 2 : 1.4);
  let r = random() * l.reduce((a, b) => a + b[1], 0);
  for (const [n, k] of l) if ((r -= k) < 0) return n;
  return null;
}
function think(e, dt) {
  const f = e.f;
  f.owner = e;
  if (!e.init) {
    e.init = 1;
    e.first = 1;
    e.pres = 0.5;
    e.sz = 1;
    held?.removeFromParent();
    e.dmg0 = e.dmgX;
    e.grow = 1;
    e.landed = 0;
    grow(e, -1);
    for (const s of spots()) s.on = s.used = false;
    const drop = e.onDie;
    e.onDie = (o) => {
      drop?.(o);
      e.stone?.removeFromParent();
      // the king is dead: the rest of the roof can let the day in
      for (const s of spots()) s.on = true;
    };
  }
  e.near = e.far = ['gopen'];
  swell(e, dt);
  carry(e);
  // the core of him: any blow of his that landed
  if (e.landed) {
    e.landed = 0;
    grow(e, 1, e.first === 0 && !e.told ? 'He laughs' : 'Grows');
    if (!e.told) {
      e.told = 1;
      banner('He grows', 'Every blow he lands feeds him. Parry the axe to cut him down', 3);
    }
  }
  if (e.an === 'gopen' && e.st === 'act' && !e.judged) {
    e.judged = 1;
    // it missed: the frost cracks off him and he is open
    if (!e.grow) {
      stun(e, 4);
      num(e.pos.x, 3, e.pos.z, 'Hungry', '#ffe9a8', 30);
      sparks(26, e.pos.x, 1.4, e.pos.z, FROST, { spd: 8, up: 3 });
    }
  }
  if (e.st === 'idle' && P.st !== 'dead' && e.cd <= 0.02) {
    const n = e.first ? 'gopen' : choose(e);
    if (n && dist(e.pos, P.pos) < ATK[n].near + 1) {
      e.first = 0;
      e.last = n;
      e.aim = null;
      begin(e, n);
    } else e.cd = 0.12;
  }
  if (e.rage) daylight(e, dt);
  else if (e.hp < e.max * 0.5 && ['idle', 'act', 'wind'].includes(e.st) && !e.broke) {
    untele(e);
    e.st = 'roar';
    e.t = 0;
    e.rage = 1;
    e.pres = 0.45;
    e.gulp = 1;
    banner('Too big for his hall', 'Bring him into the light', 2.8);
    sfx.roar();
  }
  if (e.st === 'roar') {
    // the cold of the whole hall runs into him
    for (let i = 0; i < 3; i++) {
      const a = rnd(Math.PI * 2),
        d = rnd(3, 8);
      puff(1, e.pos.x + Math.sin(a) * d, rnd(0.2, 2.5), e.pos.z + Math.cos(a) * d, FROST, {
        spd: 0.2,
        up: 0.4,
        size: 0.4,
        life: 0.4,
        power: 0.8,
      });
    }
    const n = Math.min(TOP, Math.floor(e.t / 0.24));
    if (n > e.grow) grow(e, 1);
    if (e.gulp && e.t > 1.1) {
      e.gulp = 0;
      while (e.grow < TOP) grow(e, 1);
      breach(e, true);
    }
  }
  if (e.st !== 'wind') {
    e.slipT = 0;
    return;
  }
  if (e.an === 'gstomp' && e.tele) e.tele.material.uniforms.g.value = 2;
  if (e.an === 'gbreath' && e.tele) {
    // the warning stops where the breath will
    e.tele.scale.z = clear(e, ATK.gbreath.len) / ATK.gbreath.len;
    if (Math.random() < dt * 40) {
      pointOf(f, 'beard', [0, -0.1, 0.1], v);
      puff(1, v.x, v.y, v.z, 0xf2fbff, { spd: 0.5, up: 0.4, size: 0.35, life: 0.5, power: 0.7 });
    }
  }
  if ((e.an === 'gaxe1' || e.an === 'gaxe2' || e.an === 'gopen') && Math.random() < dt * 12) {
    pointOf(f, 'jaw', [0, 0, 0.2], v);
    puff(1, v.x, v.y, v.z, 0xdff3fb, { spd: 0.5, up: 0.3, size: 0.3, life: 0.5, power: 0.6 });
  }
  if (e.an === 'gtoss') {
    if (!e.mark && e.wq > 0.45) {
      const T = (e.mark = warn({ shape: 'circle', r: 2.1 + e.grow * 0.2 }, P.pos.x, P.pos.z, 0, 0));
      let past = 0;
      L.haz.push({
        end() {
          kill(T);
          if (e.mark === T) e.mark = null;
        },
        u(d) {
          const on = e.st === 'wind' && e.an === 'gtoss' && !e.dead;
          if (on && e.wq < 0.9) {
            T.position.x = P.pos.x;
            T.position.z = P.pos.z;
            e.aim = { x: P.pos.x, z: P.pos.z };
          }
          T.material.uniforms.p.value = on ? Math.max(0, (e.wq - 0.45) / 0.55) * 0.85 : 1;
          if (!on) past += d;
          return !on && (past > 0.36 || e.st === 'stun' || e.dead);
        },
      });
    }
    e.yaw += angd(e.yaw, yawTo(e.pos, P.pos)) * Math.min(1, dt * 4);
  }
  // his feet go from under him if he swings on ice
  if (e.an === 'gaxe1' && e.wq > 0.86 && !e.slipT && G.t > (e.slipAt || 0)) {
    e.slipT = 1;
    if (iceAt(e.pos.x, e.pos.z)) {
      e.slipAt = G.t + 11;
      e.kn.set(Math.sin(e.yaw) * 9, 0, Math.cos(e.yaw) * 9);
      stun(e, 5);
      grow(e, -1);
      sfx.slam();
      shake(0.35 + e.grow * 0.1);
      num(e.pos.x, 3, e.pos.z, 'Slips', '#9fe0ff', 32);
      puff(24, e.pos.x, 0.2, e.pos.z, 0xe8f6fb, {
        spd: 6,
        up: 2,
        size: 0.7,
        life: 0.6,
        power: 0.5,
      });
    }
  }
}
bus.on('parry', (e) => {
  if (e?.type !== 'draugr' || e.dead) return;
  e.landed = 0;
  e.t = Math.max(e.t, e.an === 'gopen' ? 4 : 2.6);
  grow(e, -1, 'Smaller');
});
TYPES.draugr = {
  name: 'The Draugr King',
  title: 'The Draugr King, Who Kept His Hall',
  card: ['THE DRAUGR KING', 'Who Kept His Hall'],
  say: 'They buried him with his ship. He is still using it',
  weak: 'He grows only when his blows land. Parry the axe to cut him down, jump the ring of ice, count five cracks before the hand, and in the end bring him into the light.',
  vuln: 'burn',
  hp: 1900,
  spd: 2.7,
  r: 0.7,
  h: 0.85,
  ty: 1,
  hg: 2.3,
  mass: 6,
  boss: 1,
  phases: 1,
  camZ: 1.24,
  camL: 0.2,
  camY: 1.4,
  fxc: 0x9fdcf5,
  mkf: (s) => {
    const f = puppet('draugr', DRAUGR, s);
    f.s0 = f.s;
    f.big = 0;
    return f;
  },
  mkAnim: drive,
  mkThink: think,
  near: ['gopen'],
  far: ['gopen'],
  rageNear: [],
  rageFar: [],
};
