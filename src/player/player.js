// The player: movement, roll, parry, flask and running the current hero's attacks
import { V, TAU, rnd, damp, angd, dist, yawTo, RED } from '../core/core.js';
import { pose, react, kick } from '../animation/models.js';
import { ragdoll, unrag } from '../animation/ragdoll.js';
import { puff, sparks, arcFx, ringFx, cutFx, kill, sfx } from '../effects/fx.js';
import {
  G,
  P,
  L,
  has,
  keys,
  mouse,
  aim,
  emit,
  maxThrows,
  stat,
  shake,
  hitstop,
  slowmo,
} from '../core/state.js';
import {
  capsule,
  G_P,
  G_S,
  G_D,
  grp,
  pitAt,
  hazAt,
  iceAt,
  spikeState,
  groundAt,
} from '../world/world.js';
import { damage, heal, flash } from '../combat/combat.js';
import { stun, chip } from '../enemies/enemies.js';
import { num, buildSlots } from '../ui/ui.js';
import { pad } from '../ui/gamepad.js';
import { note, flaskMax, flaskHeal } from '../progression/progress.js';
import { ach } from '../progression/achievements.js';
import { afflict, tickPlayer, inflictOf } from '../combat/status.js';
import { cur, dressHero, swapWeapon } from './weapons.js';
import { TUNE, ease } from './tune.js';
import * as FLOW from './flow.js';
import { dev } from '../core/dev.js';
Object.assign(P, capsule(0, 4, 0.4, 0.5, G_P, 15));
export function setHero(h, fig) {
  P.hero = h;
  P.fig = fig;
  G.hero = h.id;
}
export function resetPlayer(s = {}) {
  const h = P.hero;
  unrag(P.fig);
  Object.assign(P, {
    max: s.max || h.hp,
    hp: s.hp || h.hp,
    flask: s.flask ?? flaskMax(),
    fm: Math.max(flaskMax(), s.flask || 0),
    st: 'idle',
    act: null,
    t: 0,
    inv: 0,
    parry: 0,
    buf: null,
    cd: 0,
    combo: 0,
    streak: 0,
    streakT: 0,
    thr: maxThrows(),
  });
  P.stats = { ...h.stats, ...s.stats };
  P.points = 0;
  P.lv = s.lv || 0;
  P.staM = 100 + 4 * (P.stats.end - h.stats.end);
  P.sta = P.staM;
  FLOW.refill();
  P.bu = {};
  P.ail = {};
  P.found = s.weapon || null;
  P.using = !!(s.weapon && s.using);
  dressHero();
  P.hop = 0;
  P.fig.head.visible = true;
  P.kn.set(0, 0, 0);
  P.fig.b.rotation.set(0, 0, 0);
  P.fig.g.scale.setScalar(P.fig.s);
  h.reset?.();
}
export function spend() {
  return false;
} // in-run stat levels are gone: stats grow at the Mirror of Clout in the hub
export function moveDir() {
  if (G.walkIn?.t > 0) return V(G.walkIn.x, 0, G.walkIn.z);
  if (pad.mx || pad.mz) return V(pad.mx, 0, pad.mz);
  const m = V(
    (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    0,
    (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0),
  );
  return m.lengthSq() ? m.normalize() : m;
}
export function act(a) {
  if (a === 'jump') {
    jump();
    return;
  }
  if (a === 'swap') {
    if (G.mode !== 'play' || !P.found) return;
    if (P.st === 'idle') return swapNow();
  }
  P.buf = a;
  P.bufT = P.act?.bufT || TUNE.buffer;
}
function swapNow() {
  if (swapWeapon()) buildSlots(P.hero);
}
// jump: a real hop on the physics body (A on a pad, C on the keyboard). From the ground only, standing, moving or in the
// tail of a move; it carries you over a chasm if you clear it before you come down
function jump() {
  if (G.stage) return G.stage.jump(); // an open stage has its own footing (stage/walk.js)
  if (G.mode !== 'play' || P.st === 'dead' || P.fall > 0 || P.air || P.sta <= 2) return;
  if (!(P.st === 'idle' || (P.act?.cancel && P.t > P.act.cancel))) return;
  const p = P.body.translation();
  if (Math.abs(p.y - 0.95 - groundAt(p.x, p.z)) > 0.25) return;
  P.sta -= 8;
  P.staD = 0.45;
  if (P.act) {
    P.act.end?.();
    P.act = null;
    P.st = 'idle';
  }
  P.buf = null;
  P.air = true;
  P.airT = 0;
  // on the move it is a leap forward: a quarter faster along the run, kept through the air; standing, a hop straight up
  const v = P.body.linvel(),
    m = moveDir(),
    sv = Math.hypot(P.mvx || 0, P.mvz || 0),
    ls = Math.max(sv, m.lengthSq() ? 4.5 : 0) * TUNE.leap;
  P.leap =
    ls > 2 ? (m.lengthSq() ? m.clone().setLength(ls) : V(P.mvx, 0, P.mvz).setLength(ls)) : null;
  P.body.setLinvel({ x: P.leap ? P.leap.x : v.x, y: TUNE.jump, z: P.leap ? P.leap.z : v.z }, true);
  sfx.roll();
  puff(8, P.pos.x, 0.15, P.pos.z, 0xcdb58a, { spd: 2.4, up: 1, size: 0.6, power: 0.4 });
}
export function hurt(n, e, canParry, kn = 9) {
  if (P.st === 'dead' || G.mode !== 'play') return;
  if (canParry && P.parry > 0) return parried(e);
  if (!canParry && P.parry > 0 && e?.atk?.np && G.t - (P.npT ?? -9) > 1) {
    P.npT = G.t;
    num(P.pos.x, 2.9, P.pos.z, 'Cannot parry!', '#ff7a5a', 20);
  }
  if (P.inv > 0) {
    if (P.st === 'roll' && !P.perfect) {
      P.perfect = true;
      note((s) => s.perfects++);
      slowmo(0.35, 0.28);
      P.sta = Math.min(P.staM, P.sta + 18);
      FLOW.giveRoll();
      num(P.pos.x, 2.4, P.pos.z, 'Perfect', '#ffe9a8', 24);
      ringFx(P.pos.x, P.pos.z, 2.2, 0xffe9a8, 0.4);
      P.hero.perfect?.(e);
      emit('perfect', e);
    }
    return;
  }
  if (!n) return;
  n = Math.round(n * (G.buff?.taken || 1));
  if (P.hero.absorb?.(n)) {
    P.inv = 0.25;
    return;
  }
  const tough = P.act?.poise && n < 24;
  G.duel?.onHurt?.(n, e, canParry); // the enemy tester keeps a record of what hit you (arena/arena.js)
  if (!dev.god) P.hp -= n;
  ach.note('hurt');
  if ((G.flawless || 0) >= 5) num(P.pos.x, 3.0, P.pos.z, 'Flawless broken', '#ff8a7a', 18);
  G.flawless = 0;
  P.streak = 0;
  P.streakT = 0;
  {
    const q = inflictOf(e);
    if (q) afflict(q[0], q[1]);
  }
  if (e) e.landed = n; // some feed on it (enemies/bosses/draugr.js)
  P.inv = TUNE.mercy;
  G.hurtFx = 1;
  shake(0.5);
  hitstop(0.07);
  sfx.hurt();
  sparks(16, P.pos.x, 1.1, P.pos.z, RED, { spd: 9 });
  num(P.pos.x, 2.3, P.pos.z, n, '#ff7a5a', 26);
  P.fig.fl = 0.12;
  if (e?.pos) react(P.fig, yawTo(e.pos, P.pos), Math.min(2.2, 0.6 + n / 30));
  P.hero.struck?.();
  if (P.hp <= 0 && (P.hero.lastStand?.() || G.revive?.())) {
    P.act?.end?.();
    P.act = null;
    P.st = 'idle';
    return;
  }
  if (P.hp <= 0) {
    P.hp = 0;
    P.st = 'dead';
    P.act = null;
    P.t = 0;
    {
      const y = e?.pos ? yawTo(e.pos, P.pos) : P.yaw + Math.PI;
      if (!P.fig.sk)
        ragdoll(P.fig, {
          dir: y,
          power: 1.3,
          vel: { x: P.vx || 0, z: P.vz || 0 },
          hold: true,
          life: 4.2,
        });
    }
    slowmo(0.25, 1);
    G.end = 4.4;
    document.body.classList.add('dying');
    sfx.toll?.();
    sfx.beat?.();
    setTimeout(() => sfx.beat?.(), 1100);
    flash(P.pos.x, 1.4, P.pos.z, 0x9a0f1c, 160);
    puff(46, P.pos.x, 0.9, P.pos.z, 0x8a1020, {
      spd: 2.4,
      up: 5,
      size: 0.9,
      life: 1.6,
      power: 0.9,
      spread: 0.5,
    });
    sparks(30, P.pos.x, 1, P.pos.z, 0xb01828, { spd: 7, up: 1.2, life: 0.9 });
    ringFx(P.pos.x, P.pos.z, 5, 0x7a0c16, 1.4, 1.4);
    sfx.slam();
    return;
  }
  if (!tough) {
    const y = e ? yawTo(e.pos, P.pos) : 0;
    P.kn.set(Math.sin(y) * kn, 0, Math.cos(y) * kn);
    P.act?.end?.();
    P.act = null;
    P.buf = null;
    P.st = 'hurt';
    P.t = 0;
  }
}
let vig;
function whiteFlash(a) {
  if (!vig) {
    vig = document.createElement('div');
    vig.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;background:radial-gradient(ellipse at center,rgba(255,255,255,.04) 30%,rgba(255,244,214,.7) 100%)';
    document.body.append(vig);
  }
  vig.style.transition = 'none';
  vig.style.opacity = a;
  void vig.offsetWidth;
  vig.style.transition = 'opacity .28s ease-out';
  vig.style.opacity = 0;
}
/* The best moment in combat: flash, spark streaks, ring, white vignette, hitstop then slowmo, camera punch, recoil, clang + thud. A parry right as the press lands is PERFECT: gold shockwave that staggers everyone near. */
export function parried(e) {
  const live = e && !e.dead && e.f;
  ach.note('parry', live ? e : null); // reaches the event bus as 'parry' (combat.js)
  const perfect = !!live && G.t - (P.parryAt ?? -9) < 0.1,
    x = P.pos.x + Math.sin(P.yaw) * 0.9,
    z = P.pos.z + Math.cos(P.yaw) * 0.9;
  sfx.parry(perfect ? 1 : 0.8);
  sfx.slam();
  shake(perfect ? 0.65 : 0.4);
  hitstop(perfect ? 0.12 : 0.09);
  slowmo(0.25, perfect ? 0.42 : 0.28);
  G.punch = perfect ? 1 : 0.55;
  P.sta = Math.min(P.staM, P.sta + (perfect ? 45 : 30));
  P.inv = Math.max(P.inv, 0.35);
  flash(x, 1.5, z, perfect ? 0xffe9a8 : 0xffffff, perfect ? 300 : 200);
  sparks(perfect ? 70 : 50, x, 1.3, z, 0xffffff, { spd: 19 });
  sparks(24, x, 1.3, z, 0xffd35a, { spd: 12, up: 1 });
  for (let i = 0; i < 8; i++)
    cutFx(
      x,
      1.3,
      z,
      rnd(1.6, 3.2),
      i % 2 ? 0xfff0b0 : 0xffffff,
      (i / 8) * TAU + rnd(0.4),
      rnd(-0.35, 0.35),
      0.2,
    );
  ringFx(x, z, 3.2, 0xffffff, 0.22, 3.5);
  whiteFlash(perfect ? 0.75 : 0.45);
  if (perfect) {
    ringFx(P.pos.x, P.pos.z, 9, 0xffd35a, 0.55, 3.5);
    ringFx(P.pos.x, P.pos.z, 5.5, 0xffffff, 0.3, 3);
    for (const o of L.enemies)
      if (!o.dead && o !== e && !o.host && dist(o.pos, P.pos) < 8) {
        // a duel's Host only feels a parry of its own blow or its Order
        stun(o, o.boss ? 0.5 : 1.5);
        chip(o, 25);
        const y = yawTo(P.pos, o.pos);
        if (!o.boss) o.kn.set(Math.sin(y) * 12, 0, Math.cos(y) * 12);
      }
  }
  num(P.pos.x, 2.6, P.pos.z, perfect ? 'PERFECT PARRY!' : 'PARRIED', '#ffd35a', perfect ? 42 : 34);
  P.st = 'idle';
  P.act = null;
  P.parry = 0.12;
  P.rip = 0.65;
  if (live) {
    stun(e, e.boss ? 1.2 : 1.8);
    damage(e, 14);
    chip(e, perfect ? 75 : 55);
    const y = yawTo(P.pos, e.pos);
    if (!e.boss) e.kn.set(Math.sin(y) * 14, 0, Math.cos(y) * 14);
    e.f.fl = 0.15;
    e.f.b.rotation.x = -0.5;
  }
  P.hero.parry?.(live ? e : null);
  emit('parry', e);
}
const COST = {
  get roll() {
    return TUNE.rollCost;
  },
  get parry() {
    return TUNE.parryCost;
  },
};
function tryAct() {
  const a = P.buf;
  if (!a) return;
  const c = P.act,
    free =
      P.st === 'idle' ||
      FLOW.breaks(a) ||
      (c && c.cancel && P.t > c.cancel) ||
      (a === 'roll' &&
        ['light', 'special'].includes(P.st) &&
        P.t > TUNE.rollOut &&
        !(c && c.poise && P.t < 0.3));
  if (!free) return;
  // pressed during a move: the swap waits for it to end, like every other button
  if (a === 'swap') {
    P.act?.end?.();
    P.act = P.buf = null;
    P.st = 'idle';
    swapNow();
    return;
  }
  if (a === 'drink') {
    P.buf = null;
    if (P.flask > 0 && !has('hunger') && !(P.ail.curse > 0) && P.hp < P.max) {
      P.st = 'drink';
      P.act = null;
      P.t = 0;
    }
    return;
  }
  const h = P.hero;
  if (a === 'throw') {
    if (P.thr < 1) {
      P.buf = null;
      num(P.pos.x, 2.4, P.pos.z, 'Not ready', '#f1ead8', 18);
      return;
    }
    P.thr--;
  }
  const W = a === 'light' || a === 'heavy' ? cur() : null;
  if (!W && h.slots[a] && h.ready && !h.ready(a)) {
    if (P.buf === a) P.buf = null;
    return;
  }
  if (a === 'roll' && FLOW.flowing() && !FLOW.takeRoll()) return; // none left: the press waits a moment for one
  const noCost = FLOW.flowing(), // the new design has no stamina (flow.js)
    cost = noCost
      ? 0
      : (W ? W.cost[a] : (COST[a] ?? h.cost[a] ?? 0)) * (a === 'roll' ? 1 - 0.3 * has('step') : 1);
  if (cost) {
    if (P.sta <= 2) {
      P.buf = null;
      return;
    }
    P.sta -= cost;
    P.staD = 0.55;
  }
  P.act?.end?.();
  P.buf = null;
  P.act = null;
  P.st = a;
  P.t = 0;
  P.did = 0;
  if (a === 'light' || a === 'heavy') P.lhT = G.t;
  P.hits.clear();
  if (a !== 'roll') P.yaw = yawTo(P.pos, aim);
  FLOW.closeIn();
  P.dir = V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  if (W) P.act = W[a]();
  else if (h.slots[a]) P.act = h[a]();
  if (a === 'roll') {
    P.rollAt = G.t;
    if (G.quest) G.quest.rolled = 1;
    const m = moveDir();
    if (m.lengthSq()) P.dir = m.normalize();
    P.yaw = Math.atan2(P.dir.x, P.dir.z);
    P.inv = Math.max(P.inv, TUNE.rollInv + (P.mdodge || 0));
    P.perfect = false;
    sfx.roll();
    puff(10, P.pos.x, 0.2, P.pos.z, 0xcdb58a, { spd: 3, size: 0.8, power: 0.4 });
    h.rolled?.();
  }
  if (a === 'parry') {
    P.parryAt = G.t;
    P.parry = TUNE.parryWin * (1 + 0.4 * has('iron'));
    arcFx(P.pos.x, 1.2, P.pos.z, P.yaw, 1.5, 1.6, 0xffffff, { life: 0.2 });
  }
}
// a chamber's chasms and hazards (world.js): roll over a chasm or fall in, losing a tenth of your health and coming back on the last safe block; bog slows, raised spikes cut
function chasm(dt, p, f) {
  if (G.walkIn?.t > 0) G.walkIn.t -= dt;
  if (P.fall > 0) {
    P.fall += dt;
    P.vx = P.vz = P.mvx = P.mvz = 0;
    P.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    f.g.position.set(P.pos.x, (G.stage?.sea || 0) - 16 * P.fall * P.fall, P.pos.z);
    f.g.rotation.y += dt * 4;
    if (P.fall > 0.6) {
      P.fall = 0;
      const s = P.safe || { x: 0, z: 0 },
        y = groundAt(s.x, s.z);
      P.body.setTranslation({ x: s.x, y: y + 0.95, z: s.z }, true);
      P.pos.set(s.x, y, s.z);
      f.g.position.copy(P.pos);
      P.inv = 0;
      hurt(Math.max(5, Math.round(P.max * 0.1)), null, false, 0);
      P.inv = Math.max(P.inv, 1.2);
      puff(26, s.x, 0.4, s.z, 0xcdb58a, { spd: 3, up: 3, size: 0.8 });
    }
    return true;
  }
  if (P.st === 'dead' || G.mode !== 'play') return false;
  if (
    G.stage
      ? G.stage.sunk()
      : P.st !== 'roll' && !P.act?.thru && !P.hold && p.y < 1.4 && pitAt(p.x, p.z)
  ) {
    P.fall = 1e-3;
    P.act?.end?.();
    P.act = null;
    P.buf = null;
    P.st = 'idle';
    P.inv = 9;
    sfx.roll();
    return true;
  }
  if (G.stage) return false;
  const hz = hazAt(p.x, p.z);
  if (
    P.st !== 'roll' &&
    !hz &&
    !pitAt(p.x, p.z, 1.2) &&
    Math.abs(p.y - 0.95 - groundAt(p.x, p.z)) < 0.3
  )
    P.safe = { x: p.x, z: p.z };
  P.ice = !P.air && iceAt(p.x, p.z);
  if (hz === 'bog') P.ail.slow = Math.max(P.ail.slow || 0, 0.25);
  else if (hz === 'spike' && spikeState() === 2 && P.st !== 'roll' && P.inv <= 0)
    hurt(9, null, false, 0);
  return false;
}
export function stepPlayer(dt) {
  const p = P.body.translation(),
    h = P.hero,
    f = P.fig;
  P.pos.set(p.x, Math.max(0, p.y - 0.9), p.z);
  if (chasm(dt, p, f)) return;
  P.t += dt;
  P.inv -= dt;
  P.parry -= dt;
  P.rip -= dt;
  if (P.rip > 0 && Math.random() < dt * 18)
    sparks(1, P.pos.x + Math.sin(P.yaw) * 0.7, 1.3, P.pos.z + Math.cos(P.yaw) * 0.7, 0xffd35a, {
      spd: 2.5,
    });
  P.comboT -= dt;
  P.bufT -= dt;
  if (P.streakT > 0 && (P.streakT -= dt) <= 0) P.streak = 0;
  if (P.cd > 0) P.cd -= dt;
  if (P.thr < maxThrows())
    P.thr = Math.min(maxThrows(), P.thr + (dt / 2.3) * (1 + 0.4 * has('sling') + (P.mhands || 0)));
  if (P.bufT <= 0) P.buf = null;
  P.staD -= dt;
  if (P.staD <= 0)
    P.sta = Math.min(
      P.staM,
      P.sta +
        44 *
          dt *
          (1 + (P.mreg || 0) + 0.35 * has('wind') + 0.025 * (stat('end') - 10)) *
          (P.ail.frost > 0 ? 0.4 : 1),
    );
  FLOW.tickFlow(dt);
  h.tick?.(dt);
  tickPlayer(dt);
  const own = !cur(),
    rng = own ? h.ranged : cur().ranged;
  if (mouse.down && !P.buf && FLOW.chains()) act('light');
  let vx = 0,
    vz = 0,
    arm = null,
    armB = h.id === 'kael' && own ? [0.2, 0.55] : null,
    k = 18,
    spin = 0,
    lean = 0,
    crouch = 1,
    tw = 0,
    hp = 0;
  if (P.st !== 'dead' && G.mode === 'play') tryAct();
  const m = moveDir(),
    face = yawTo(P.pos, aim),
    spd =
      h.spd *
      TUNE.speed *
      (G.buff?.move || 1) *
      (1 + 0.08 * has('swift')) *
      (P.ail.frost > 0 ? 0.72 : 1) *
      (P.ail.slow > 0 ? 0.75 : 1);
  // moving cuts the tail off an attack, so controls never feel stuck
  if (P.act && P.act.cancel && P.t > P.act.cancel && m.lengthSq() && P.did >= P.act.at.length) {
    P.act.end?.();
    P.act = null;
    P.st = 'idle';
  }
  if (P.act) {
    const a = P.act;
    while (P.act === a && P.did < a.at.length && P.t >= a.at[P.did]) a.fn(P.did++);
    if (P.act === a) {
      a.step?.(dt);
      if (rng) P.yaw += angd(P.yaw, face) * (1 - Math.exp(-14 * dt));
      arm = a.arm?.(P.t);
      armB = a.armB?.(P.t) || armB;
      k = a.k || 20;
      lean = typeof a.lean === 'function' ? a.lean(P.t) : a.lean || 0;
      crouch = typeof a.crouch === 'function' ? a.crouch(P.t) : a.crouch || 1;
      tw = a.twist?.(P.t) || 0;
      hp = a.hop?.(P.t) || 0;
      const l = FLOW.lunge(a.lunge?.(P.t) || 0);
      const mvv = a.mv ? Math.min(1, a.mv + 0.22) : 0;
      vx = Math.sin(P.yaw) * l + m.x * spd * mvv;
      vz = Math.cos(P.yaw) * l + m.z * spd * mvv;
      if (P.t > a.dur) {
        a.end?.();
        if (P.act === a) {
          P.act = null;
          P.st = 'idle';
        }
      }
    }
  } else if (P.st === 'idle' && G.stage) {
    [vx, vz] = G.stage.run(dt, m, spd, face);
    if (P.slide) {
      crouch = 0.6;
      lean = -0.42;
    }
  } else if (P.st === 'idle') {
    P.sprint = P.sprint && P.holdRoll?.() && m.lengthSq() && P.sta > 1;
    const k2 = P.sprint ? TUNE.sprint : 1;
    if (P.sprint) {
      P.sta -= TUNE.sprintSta * dt;
      P.staD = 0.35;
    }
    // walking eases toward the stick (TUNE.accel / decel, instant at 0); P.mvx/mvz hold last frame's velocity
    const ox = P.mvx || 0,
      oz = P.mvz || 0;
    [vx, vz] = ease(P, m.x * spd * k2, m.z * spd * k2, dt);
    if (P.ice) {
      // no grip: the speed he had, a roll's too, carries on and the stick only bends it
      const q = 1 - Math.exp(-2.6 * dt);
      vx = ox + (m.x * spd * k2 * 1.12 - ox) * q;
      vz = oz + (m.z * spd * k2 * 1.12 - oz) * q;
    }
    if (P.air && P.leap) {
      // a leap keeps its momentum, with a little steering from the stick, and he turns to face where he is flying
      vx = P.leap.x * 0.8 + vx * 0.2;
      vz = P.leap.z * 0.8 + vz * 0.2;
      P.yaw += angd(P.yaw, Math.atan2(P.leap.x, P.leap.z)) * (1 - Math.exp(-14 * dt));
    } else
      P.yaw +=
        angd(P.yaw, P.sprint ? Math.atan2(m.x, m.z) : face) * (1 - Math.exp(-TUNE.turn * dt));
  } else if (P.st === 'roll') {
    const q = P.t / TUNE.rollDur,
      s = TUNE.rollSpd * (1 - q * 0.5);
    P.sprint = true;
    vx = P.dir.x * s;
    vz = P.dir.z * s;
    spin = Math.min(1, q) * TAU;
    crouch = 0.74;
    h.rollTick?.();
    if (P.t > TUNE.rollDur) P.st = 'idle';
  } else if (P.st === 'parry') {
    arm = [0.2, -1.15];
    armB = [0.4, -0.4];
    k = 40;
    if (P.t > (FLOW.flowing() ? FLOW.FLOW.miss : 0.46)) P.st = 'idle';
  } else if (P.st === 'drink') {
    armB = [0.5, -1.1];
    k = 14;
    vx = m.x * 1.8;
    vz = m.z * 1.8;
    if (P.t > 0.75) {
      P.flask--;
      heal(flaskHeal(), 1);
      sfx.heal();
      puff(30, P.pos.x, 0.6, P.pos.z, 0x9fe07a, { up: 4, size: 0.6 });
      P.st = 'idle';
    }
  } else if (P.st === 'hurt') {
    lean = -0.3;
    if (P.t > TUNE.hurtDur) P.st = 'idle';
  } else if (P.st === 'dead') {
    crouch = P.t < 0.35 ? 0.6 : 1;
    lean = P.t < 0.3 ? 0.35 : -1.5 * Math.min(1, (P.t - 0.3) * 3);
  } else P.st = 'idle';
  P.mvx = vx;
  P.mvz = vz;
  const thru = P.st === 'roll' || !!P.act?.thru;
  if (thru !== P.thru) {
    P.thru = thru;
    P.col.setCollisionGroups(grp(G_P, thru ? G_S | G_D : 15));
  }
  P.kn.multiplyScalar(Math.exp(-7 * dt));
  P.vx = vx;
  P.vz = vz;
  if (G.stage) G.stage.move(dt, vx + P.kn.x, vz + P.kn.z, f);
  // in the air the body keeps its own rise and fall; on the ground nothing may lift it more than a step
  else if (P.air) {
    P.airT += dt;
    const vy = P.body.linvel().y;
    if ((P.airT > 0.15 && vy <= 0.3 && p.y - 0.95 - groundAt(p.x, p.z) < 0.08) || P.airT > 3) {
      P.air = false;
      kick(f, 'sq', P.leap ? -3.4 : -2.6); // the landing squashes him down into his knees, then he springs back
      kick(f, 'pit', P.leap ? 3 : 1.5);
      P.leap = null;
      puff(10, P.pos.x, 0.12, P.pos.z, 0xcdb58a, { spd: 3, up: 0.8, size: 0.7, power: 0.4 });
      sfx.step?.();
    }
  }
  if (!G.stage)
    P.body.setLinvel(
      {
        x: vx + P.kn.x,
        // in the air nothing may lift him faster than the jump itself would (TUNE.jump against TUNE.gravity): clipping
        // the corner of a block used to launch him to twice his height
        y: P.air
          ? Math.min(P.body.linvel().y, TUNE.jump + 0.6 - TUNE.gravity * P.airT)
          : Math.min(P.body.linvel().y, 1.5),
        z: vz + P.kn.z,
      },
      true,
    );
  f.g.position.copy(P.pos);
  f.g.position.y += (P.hop || 0) + hp;
  f.g.rotation.y = P.yaw;
  const v = Math.hypot(vx, vz);
  f.vx = vx;
  f.vz = vz;
  f.look = P.st === 'dead' ? null : yawTo(P.pos, aim);
  f.trailC = cur()?.color ?? P.hero.color;
  f.crouch = crouch;
  f.tuck = P.st === 'roll' ? 1 : P.air ? (P.leap ? 0.12 : 0.35) : 0;
  f.airborne = P.air;
  f.leap = P.leap ? 1 : 0;
  f.vy = P.air ? P.body.linvel().y : 0;
  if (P.air) f.crouch = 0.8; // knees drawn up in the air
  const pw = f.walk;
  pose(f, P.act && P.act.lunge?.(P.t) ? 1.5 : P.st === 'roll' ? 0 : v, dt, arm, k, armB);
  if (v > 4 && P.st !== 'roll' && Math.floor(pw / Math.PI) !== Math.floor(f.walk / Math.PI)) {
    puff(P.sprint ? 5 : 2, P.pos.x, 0.12, P.pos.z, 0xcdb58a, {
      spd: 1.2,
      up: 0.9,
      size: 0.42,
      life: 0.35,
      power: 0.4,
    });
    sfx.step?.();
  }
  f.torso.rotation.y += tw;
  f.b.rotation.x = spin || damp(f.b.rotation.x > 3 ? 0 : f.b.rotation.x, lean, 14, dt);
  if (spin) f.b.position.y = 0.6 * Math.sin(spin / 2);
  if (P.st !== 'dead')
    for (let i = L.souls.length - 1; i >= 0; i--) {
      const s = L.souls[i],
        d = dist(s.m.position, P.pos);
      s.t += dt;
      s.m.rotation.y += dt * 3;
      s.m.position.y = 0.8 + Math.sin(s.t * 3) * 0.12;
      if (d < 5.5) {
        const y = yawTo(s.m.position, P.pos);
        s.m.position.x += Math.sin(y) * 11 * dt;
        s.m.position.z += Math.cos(y) * 11 * dt;
      }
      if (d < 0.7) {
        if (P.hp < P.max) heal(s.heal, 1);
        else {
          P.sta = Math.min(P.staM, P.sta + 14);
          P.thr = Math.min(maxThrows(), P.thr + 0.25);
          num(P.pos.x, 2.2, P.pos.z, '+Stamina', '#8fd05a', 18);
        }
        sfx.heal();
        kill(s.m);
        L.souls.splice(i, 1);
      }
    }
}
