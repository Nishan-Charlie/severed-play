// The weapon in hand (W; change it only through setW) and the moves weapons are built from: one hit (strike), arcs, lines,
// slams, missiles, gusts and whirlwinds, the combo kit, launches, delayed effects (later) and stacking slows.
import { V, TAU, rnd, clamp, dist, yawTo, scene } from '../../core/core.js';
import { puff, arcFx, lanceFx, ringFx, sfx } from '../../effects/fx.js';
import { G, P, L, stat, shake, hitstop } from '../../core/state.js';
import { hit, sweep, shoot, foes, near } from '../../combat/combat.js';
import { mow, groundAt } from '../../world/world.js';
import { spawnShockwave, spawnTornado, spawnWindBlade } from '../../animation/projectiles.js';
import { stir } from '../../world/air.js';
import { AFFIX } from './weaponRoll.js';
import { WEAPON_LOOK } from '../../effects/slashLooks.js';

let W = null;
const setW = (v) => (W = v); // the weapon in use, or null for the hero's own
export const cur = () => (P.using && P.found ? P.found : null);
const spd = () => 1 / (1 + 0.012 * (stat('dex') - 10) + (W?.affix === 'swift' ? 0.15 : 0));
// one weapon hit: scaled damage, status, affix, and the hero's own on-hit rule
function strike(e, n, dir, o = {}) {
  const w = W;
  if (!w) return;
  let m = w.mult * (w.affix === 'mighty' ? 1.18 : 1);
  const b = w.affix === 'keen' && Math.random() < 0.15;
  if (b) m *= 2;
  const st = [];
  if (w.status) st.push([w.status[0], w.status[1] * (o.sk ?? 1)]);
  if (AFFIX[w.affix]?.[2]) st.push([AFFIX[w.affix][2], 16 * (o.sk ?? 1)]);
  if (hit(e, n * m, dir, { color: w.color, ...o, big: o.big || b, st })) {
    if (o.hs) hitstop(o.hs);
    if (o.sh && shT !== G.t) {
      shT = G.t;
      shake(o.sh);
    }
    if (o.up) launch(e, o.up, 0.75);
    if (w.affix === 'thirsty') P.hp = Math.min(P.max, P.hp + 1);
    P.hero.weaponHit?.(e);
  }
}
// skill effects (animation/projectiles.js): a spot on the floor, and a ring that stops at radius r
const onFloor = (p) => V(p.x, groundAt(p.x, p.z), p.z);
const wave = (p, r, color, life = 0.4) => spawnShockwave(scene, onFloor(p), r, color, life);
const arc = (r, a, n, o = {}) => {
  arcFx(P.pos.x, o.y || 1.1, P.pos.z, P.yaw, r, Math.min(a, 6.2), W.color, {
    flip: o.flip ?? -1,
    tilt: o.tilt ?? (a > 6 ? 0 : 0.22 * (o.flip ?? -1)), // back and forth cuts lean opposite ways
    look: WEAPON_LOOK[W.id],
    follow: P.pos,
    life: o.life || 0.24,
  });
  sweep({ shape: a > 6 ? 'circle' : 'arc', r, a }, P.yaw, (e) => strike(e, n, P.yaw, o));
};
const line = (len, w, n, o = {}) => {
  lanceFx(
    P.pos.x + (Math.sin(P.yaw) * len) / 2,
    1.05,
    P.pos.z + (Math.cos(P.yaw) * len) / 2,
    P.yaw,
    len,
    W.color,
    { width: 1.1, look: WEAPON_LOOK[W.id] },
  );
  sweep({ shape: 'line', len, w }, P.yaw, (e) => strike(e, n, P.yaw, o));
};
const ahead = (d) => ({ x: P.pos.x + Math.sin(P.yaw) * d, z: P.pos.z + Math.cos(P.yaw) * d });
const slam = (p, r, n, o = {}) => {
  puff(18, p.x, 0.3, p.z, 0xcdb58a, { spd: r * 2.4, up: 2, size: 1, power: 0.4 });
  // o.wave: a solid shockwave in that colour; o.ring 0: another effect already marks the spot
  if (o.wave) wave(p, r, o.wave);
  else if (o.ring !== 0) ringFx(p.x, p.z, r, W.color, 0.4);
  sfx.slam();
  shake(0.35);
  mow(p.x, p.z, r);
  sweep(
    { shape: 'circle', r },
    P.yaw,
    (e) => strike(e, n, yawTo(p, e.pos), { heavy: 1, kb: 9, ...o }),
    V(p.x, 0, p.z),
  );
};
const missile = (yaw, o) => {
  const w = W;
  shoot({
    x: P.pos.x,
    z: P.pos.z,
    yaw,
    color: w.color,
    dmg: 0,
    ...o,
    opts: { kb: 0, silent: 1 },
    hit(e) {
      const k = W;
      setW(w);
      strike(e, o.n, yaw, o.so);
      setW(k);
    },
  });
};
// a gust: a cone of wind that throws enemies back; pale streaks and dust run along it
const gust = (len, a, n, kb) => {
  const x = P.pos.x,
    z = P.pos.z,
    y = P.yaw;
  const fwd = V(Math.sin(y), 0, Math.cos(y));
  spawnWindBlade(scene, onFloor(P.pos), fwd, (len - 0.95) / 0.22, 0.22);
  for (let i = 0; i < 14; i++) {
    const o = rnd(-a / 2, a / 2),
      d = rnd(0.6, len * 0.6);
    puff(1, x + Math.sin(y + o) * d, rnd(0.3, 1.6), z + Math.cos(y + o) * d, 0xe8f6f0, {
      dir: y + o,
      cone: 0.2,
      spd: len * 2.4,
      size: 0.55,
      life: 0.3,
    });
  }
  stir(1);
  mow(x + (Math.sin(y) * len) / 2, z + (Math.cos(y) * len) / 2, len / 2);
  sweep({ shape: 'arc', r: len, a }, y, (e) => strike(e, n, yawTo(P.pos, e.pos), { kb, wind: 1 }));
};
// a whirlwind that walks forward, drags the crowd into its eye and throws them out when it dies down
function cyclone(yaw) {
  const w = W,
    c = V(P.pos.x + Math.sin(yaw) * 1.5, 0, P.pos.z + Math.cos(yaw) * 1.5);
  let t = 0,
    tick = 0;
  stir(1);
  // skill effects are cleared with the hazards, so end() has nothing to take down
  const funnel = spawnTornado(scene, onFloor(c), 2.3);
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      tick -= dt;
      const sp = t < 1.9 ? 6.5 : 0;
      c.x += Math.sin(yaw) * sp * dt;
      c.z += Math.cos(yaw) * sp * dt;
      funnel.position.set(c.x, groundAt(c.x, c.z), c.z);
      const a = t * 14,
        h = rnd(0.1, 2.6),
        r = 0.5 + h * 0.45;
      puff(1, c.x + Math.sin(a) * r, h, c.z + Math.cos(a) * r, w.color, {
        size: 0.5,
        life: 0.25,
        spd: 1,
      });
      if (Math.random() < dt * 20) mow(c.x, c.z, 1.6);
      for (const e of foes()) {
        const d = dist(e.pos, c);
        if (d < 3.4 && !e.boss) {
          const k = Math.min(6, (3.4 - d) * 3) / (e.mass || 1);
          e.kn.x += ((c.x - e.pos.x) / (d || 1)) * k * dt * 6;
          e.kn.z += ((c.z - e.pos.z) / (d || 1)) * k * dt * 6;
        }
      }
      if (tick <= 0) {
        tick = 0.28;
        const k = W;
        setW(w);
        for (const e of near(c.x, c.z, 2.2)) strike(e, 7, rnd(TAU), { kb: 1, wind: 1, silent: 1 });
        setW(k);
      }
      if (t < 2.3) return false;
      const k = W;
      setW(w);
      wave(c, 3.4, 0xe8f6f0);
      puff(20, c.x, 0.8, c.z, 0xe8f6f0, { spd: 9, up: 2, size: 0.9, life: 0.4 });
      for (const e of near(c.x, c.z, 3.4))
        strike(e, 24, yawTo(c, e.pos), { kb: 14, wind: 1, heavy: 1 });
      setW(k);
      sfx.slam();
      shake(0.25);
      return true;
    },
  });
}
const step = (n) => {
  P.combo = P.comboT > 0 ? (P.combo + 1) % n : 0;
  P.comboT = 1;
  return P.combo;
};
/* Combo kit (katana, daggers, hammer, spear, greataxe). Actions may also carry twist(t), hop(t), and lean(t)/crouch(t) as functions (player.js applies them).
   A string of lights remembers its length: a heavy after two or more lights is that weapon's ender, and a light just after a roll is its dash attack. */
let shT = -1;
const CH = { id: '', n: 0 };
const kf = (t, k) => {
  if (t <= k[0][0]) return [k[0][1], k[0][2]];
  for (let i = 1; i < k.length; i++)
    if (t < k[i][0]) {
      const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return [k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u, k[i - 1][2] + (k[i][2] - k[i - 1][2]) * u];
    }
  const q = k[k.length - 1];
  return [q[1], q[2]];
}; // arm pose keys [time,yaw,raise]
const ez = (t, a, b) => clamp((t - a) / (b - a), 0, 1),
  hump = (t, a, b, h) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI) * h);
const lite = (n) => {
    const c = step(n);
    CH.id = W.id;
    CH.n = c + 1;
    return c;
  },
  ender = () => P.comboT > 0 && CH.id === W.id && CH.n >= 2,
  endCombo = () => {
    P.comboT = 0;
    CH.n = 0;
  };
const rolled = () => {
    const r = G.t - (P.rollAt ?? -9) < 0.72;
    P.rollAt = -9;
    return r;
  },
  firstHit = () => {
    P.combo = 0;
    P.comboT = 1;
    CH.id = W.id;
    CH.n = 1;
  };
// one swing: wind-up pose p0, struck pose p1, torso twist tw, a step in as it lands; o.go replaces the default arc
function sw(s, o) {
  const w = o.at * s;
  return {
    clip: o.clip, // the animation a Blender-made hero plays for it (tools/blender/weapon_moves.py)
    dur: o.d * s,
    at: [w],
    cancel: o.cn * s,
    bufT: 0.36,
    poise: o.poise,
    k: o.k || 38,
    mv: o.mv ?? 0.4,
    arm: (t) => (t < w ? o.p0 : o.p1),
    armB: o.armB,
    twist: (t) => {
      const a = o.tw?.[0] || 0,
        b = o.tw?.[1] || 0;
      return t < w ? a * ez(t, 0, w) : a + (b - a) * ez(t, w, w + 0.09 * s);
    },
    lean: (t) => (t < w ? (o.l0 ?? -0.12) : (o.l1 ?? 0.35)),
    crouch: (t) => (t < w ? o.c0 || 1 : 1),
    hop: o.hop && ((t) => hump(t, o.hop[0] * s, w, o.hop[1])),
    lunge: (t) => (t > w - (o.lb ?? 0.07) * s && t < w + (o.lt ?? 0.1) * s ? o.ln || 0 : 0),
    fn() {
      o.snd?.();
      if (o.go) o.go();
      else
        arc(o.r, o.a, o.n, {
          flip: o.flip,
          tilt: o.tilt,
          y: o.y,
          kb: o.kb,
          stun: o.stun,
          hs: o.hs,
          sh: o.sh,
          heavy: o.hv,
          life: o.life,
        });
      o.fx?.();
    },
  };
}
// foes thrown into the air for a moment (real height: the body is lifted, then gravity takes it back)
function launch(e, h, T) {
  if (e.dead || e.boss || e.f.wing || e.st === 'spawn') return;
  let t = 0;
  const o = e.off + 0.02;
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      if (e.dead) return true;
      const p = e.body.translation();
      e.body.setTranslation(
        { x: p.x, y: o + Math.sin(Math.min(1, t / T) * Math.PI) * h, z: p.z },
        true,
      );
      return t >= T;
    },
  });
}
function blinkTo(x, z) {
  P.body.setTranslation({ x, y: P.body.translation().y, z }, true);
  P.pos.x = x;
  P.pos.z = z;
}
// run f in t seconds of game time (not setTimeout, so the manual time step keeps working); the weapon in hand then is the one that swung
const later = (t, f) => {
  const w = W;
  L.haz.push({
    end() {},
    u(dt) {
      if ((t -= dt) > 0) return false;
      const k = W;
      setW(w);
      f();
      setW(k);
      return true;
    },
  });
};
// Slows from several sources at once (goo, dung puddles): e.sp is the enemy's speed multiplier; each source expires on its own and the original is restored
function slowE(e, key, m, t) {
  if (e.dead || e.st === 'spawn') return;
  (e.sl || (e.sl = {}))[key] = { m, t };
  if (e.slOn) return;
  e.slOn = 1;
  e.slBase = e.sp;
  const off = () => {
    e.sp = e.slBase;
    e.slOn = 0;
    e.sl = {};
  };
  L.haz.push({
    end() {
      if (e.slOn) off();
    },
    u(dt) {
      if (e.dead) {
        off();
        return true;
      }
      let p = 1,
        any = 0;
      for (const k in e.sl) {
        const s = e.sl[k];
        if ((s.t -= dt) > 0) {
          p *= s.m;
          any = 1;
        }
      }
      if (!any) {
        off();
        return true;
      }
      e.sp = e.slBase * p;
      return false;
    },
  });
}

export {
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
  blinkTo,
  gust,
  cyclone,
  onFloor,
  wave,
};
