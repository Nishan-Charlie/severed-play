// One enemy's life: spawn, death, stun and wake, and stepEnemy, the camp > alert > idle > wind > act > winded loop run every frame.
import { THREE, V, TAU, clamp, damp, angd, dist, yawTo, RED } from '../core/core.js';
import { random, randomStep, rnd, pickOne, diceOf } from '../core/random.js';
import { figure, pose, SW, kick } from '../animation/models.js';
import { puff, sparks, ringFx, telegraph, kill, sfx } from '../effects/fx.js';
import { G, P, L, shake } from '../core/state.js';
import {
  world,
  capsule,
  G_E,
  G_S,
  G_P,
  G_D,
  solid,
  open,
  los,
  toward,
  steps,
  props,
  breakProp,
  mow,
  PLAZA,
  home,
  campSpots,
} from '../world/world.js';
import { hurt } from '../player/player.js';
import { num, banner, toast } from '../ui/ui.js';
import { meet } from '../progression/progress.js';
import { tickStatus, STATUS } from '../combat/status.js';
import { regroup } from '../run/waves.js';
import * as S from './steer.js';
import { TYPES, FOE, TRAITS, ATK } from './foeData.js';
import { swarmIdle, SLOT, steerIdle, SO2, SO, endTurn, hash, slots } from './foeTurns.js';
import { bar, mark, tickPost, heals, postFx } from './posture.js';
import { pillarFire, pry, strike, D, orb } from './foeAttacks.js';
import { release, MOVE, hopMul } from './slimeWraith.js';

const tv = V(),
  bold = () => [0.8, 1, 1.28][G.diff ?? 1];
export function spawn(type, x, z, { elite = null, squad = null, yaw = 0 } = {}) {
  const T = TYPES[type],
    s = T.boss ? 1 : elite ? 1.22 : rnd(0.95, 1.05),
    f = T.mkf ? T.mkf(s * (T.scale || 1)) : figure(T.fig || type, s * (T.scale || 1)),
    lv = G.round - 1;
  f.ty = T.ty ?? (T.boss || f.quad || f.wing || type === 'gourd' ? 1 : 1.24);
  const e = {
    type,
    ...T,
    f,
    r: T.r * s,
    hp:
      T.hp *
      (elite ? 1.9 : 1) *
      (T.boss
        ? (1 + 0.38 * Math.max(0, Math.floor(G.round / 5) - 1) * 1.15) * FOE.boss
        : (1 + lv * 0.1 + lv * lv * 0.003) * FOE.hp) *
      bold(),
    dmgX: ((T.boss ? 1.1 : 1.08) + lv * 0.04) * bold() * FOE.dmg,
    spd: T.spd * FOE.spd * (G.buff?.foeSpd || 1),
    elite,
    squad,
    st: 'spawn',
    t: 0,
    yaw,
    marks: 0,
    kn: V(),
    cd: rnd(0.3, 1),
    pos: V(x, 0, z),
    sp: (elite === 'swift' ? 1.3 : 1) * (1 + Math.min(0.12, lv * 0.008)),
    side: pickOne([-1, 1]),
    turn: false,
    wait: rnd(2),
    home: V(x, 0, z),
    post: 0,
    pmax: 100,
    broke: 0,
    pimm: 0,
    pT: 0,
    pres: T.boss ? 0.4 : T.mass >= 3 ? 0.7 : T.pool === 'light' ? 1.25 : 1,
  };
  if (elite && TRAITS[elite][2]) e.inflict = [TRAITS[elite][2], 45];
  if (T.fig && !elite) f.m.color.set(T.tint || 0xb8a8d8);
  e.max = e.hp;
  const cr = T.boss ? e.r : Math.min(T.cr || 0.42, e.r);
  Object.assign(
    e,
    capsule(x, z, cr, T.h * s * f.ty, G_E, T.fly ? G_E | G_P : G_S | G_E | G_P | G_D),
  );
  if (T.fly) e.body.setGravityScale(0, true);
  e.off = cr + T.h * s * f.ty;
  if (elite) e.f.m.color.set(TRAITS[elite][1]).lerp(new THREE.Color(0xffffff), 0.5);
  f.g.position.set(x, 0, z);
  f.g.rotation.y = yaw;
  f.g.scale.setScalar(0.01);
  e.stam = e.stamMax = T.boss ? 99 : (T.stam || 2) + (G.round > 10 ? 1 : 0);
  e.pool = T.pool || (T.ranged ? 'ranged' : 'melee');
  if (T.boss) {
    e.bb = bar(0x2b2233, 8);
    e.sb = bar(0xffd35a, 9);
  }
  if (T.role) e.role = T.role;
  else if (
    !T.boss &&
    !elite &&
    ['grunt', 'spear', 'shield', 'duelist'].includes(type) &&
    G.round >= 5 &&
    random() < 0.14 &&
    !L.enemies.some((o) => o.role === 'banner')
  )
    e.role = 'banner';
  if (e.role) mark(e);
  if (!T.boss) {
    e.bb = bar(0x2b2233, 8);
    e.ub = bar(0xffffff, 9, false);
    e.sb = bar(0xffd35a, 9);
    e.bar = bar(elite ? 0xf0b53a : 0xd8452f, 9);
  }
  S.init(e);
  e.mv = T.mv || 'melee';
  if (e.mv === 'swarm')
    e.sw = new S.Swoop().config({
      R: rnd(4.4, 5.8),
      h: 1.35,
      w: 1.7,
      dive: 0.6,
      through: 2.6,
      climb: 1.1,
      speed: 13,
      bob: 0.22,
    });
  if (!T.boss && (T.atk || []).some((n) => ATK[n]?.skid)) e.ch = new S.Charge();
  L.enemies.push(e);
  puff(18, x, 0.4, z, 0xe8d9b0, { spd: 2, up: 3, size: 0.8, life: 0.7, power: 0.5 });
  return e;
}
// warning time before an attack lands: a little shorter in later waves, never under 80% of the listed time
const windT = (a) => a.wind * FOE.wind * Math.max(0.8, 1 - G.round * 0.01);
const untele = (e) => {
  if (e.tele) {
    kill(e.tele);
    e.tele = null;
  }
};
export function foeDied(e) {
  untele(e);
  if (e.hold) release(e);
  e.onDie?.(e);
  world.removeRigidBody(e.body);
  for (const b of [e.bb, e.bar, e.sb, e.ub, e.dm, e.dmo, ...(e.mk || [])])
    if (b) b.removeFromParent();
  e.ub?.material.dispose();
  e.dm?.material.dispose();
  e.dmo?.material.dispose();
  const i = L.enemies.indexOf(e);
  if (i >= 0) L.enemies.splice(i, 1);
  if (e.elite === 'volatile')
    pillarFire(e.pos.x, e.pos.z, 3, 0.95, 22, { pos: e.pos.clone(), dead: true });
  if (e.boss) for (const o of [...L.enemies]) o.hp = Math.min(o.hp, 1);
}
export function removeFoe(e) {
  untele(e);
  if (e.hold) release(e);
  world.removeRigidBody(e.body);
  e.f.g.removeFromParent();
  for (const b of [e.bb, e.bar, e.sb, e.ub, e.dm, e.dmo, ...(e.mk || [])])
    if (b) b.removeFromParent();
  e.ub?.material.dispose();
  e.dm?.material.dispose();
  e.dmo?.material.dispose();
}
export function stun(e, t) {
  if (e.dead) return;
  if (e.broke > 0) t = Math.max(t, e.broke);
  untele(e);
  e.st = 'stun';
  e.t = t;
  e.turn = false;
}
export function wake(e) {
  if (e.st === 'camp' || e.st === 'alert') {
    const l = e.squad ? L.enemies.filter((o) => o.squad === e.squad && o.st === 'camp') : [e];
    for (const o of l) {
      o.st = 'alert';
      o.t = o === e ? 0 : -rnd(0.1, 0.6);
      num(o.pos.x, 2.6 * o.f.s, o.pos.z, '!', '#ffcf3a', 38);
    }
    if (l.length) sfx.horn();
  }
}
export function begin(e, name) {
  const a = ATK[name];
  if (a.cdn) (e.cdT || (e.cdT = {}))[name] = G.t + a.cdn;
  e.atk = a;
  e.an = name;
  e.st = 'wind';
  e.t = e.wq = 0;
  e.hitP = false;
  e.hl = undefined;
  if (a.kind === 'leap') {
    e.from = e.pos.clone();
    e.to = P.pos.clone();
    if (a.rng && dist(e.from, e.to) > a.rng) {
      tv.subVectors(e.to, e.from).setLength(a.rng);
      e.to.copy(e.from).add(tv);
    }
    if (G.boss) {
      tv.subVectors(e.to, home);
      if (tv.length() > PLAZA - 2) e.to.copy(home).add(tv.setLength(PLAZA - 2));
    }
    if (!open(e.to.x, e.to.z) && !G.boss) e.to.copy(e.pos);
    e.tele = telegraph({ shape: 'circle', r: a.r }, e.to.x, e.to.z, 0);
  } else if (a.shape) e.tele = telegraph(a, e.pos.x, e.pos.z, e.yaw);
  if (e.tele) e.tele.material.uniforms.g.value = pry(a) ? 1 : 0;
}
export function stepEnemy(e, dt) {
  diceOf(e);
  const p = e.body.translation();
  e.pos.set(p.x, Math.max(0, p.y - e.off), p.z);
  if (!e._met && !G.duel && e.st !== 'spawn' && e.st !== 'camp') {
    e._met = true;
    if (meet(e.type) && TYPES.propertyIsEnumerable(e.type))
      toast(e.name, 'card activated in Enemy Catalog');
  }
  const f = e.f,
    d = dist(e.pos, P.pos),
    to = yawTo(e.pos, P.pos);
  const slow =
    (P.hero.slow?.(e) ?? 1) *
    (e.cold > 0 ? 0.6 : 1) *
    e.sp *
    (e.rage ? 1.18 : 1) *
    (e.bf > 0 ? 1.12 : 1);
  let vx = 0,
    vz = 0,
    arm = null,
    k = 14,
    armB = e.guard ? [0.45, 0.05] : null;
  e.stz = false;
  if (e.sd) e.sd.yaw = e.yaw;
  e.t += dt;
  e.cd -= dt * slow;
  f.crouch = 1;
  P.hero.foeTick?.(e, dt);
  tickStatus(e, dt);
  if (e.dead) return;
  tickPost(e, dt);
  if (e.hold && e.st !== 'xact') release(e);
  e.mkThink?.(e, dt);
  if (e.dead) return;
  if (e.bf > 0) e.bf -= dt;
  if (e.role === 'banner')
    for (const o of L.enemies)
      if (o !== e && !o.boss && !o.dead && dist(o.pos, e.pos) < 9) o.bf = 0.6;
  const turn = (s) => (e.yaw += clamp(angd(e.yaw, to), -s * dt, s * dt));
  const go = (s) => {
    if (d > 13) s *= 1.4;
    const sight =
      e.fly ||
      (d < 16 &&
        los(e.pos, P.pos) &&
        open(e.pos.x + Math.sin(to) * 1.2, e.pos.z + Math.cos(to) * 1.2));
    const w = sight || e.boss ? { x: Math.sin(to), z: Math.cos(to) } : toward(e.pos);
    vx += w.x * s;
    vz += w.z * s;
    if (!sight && !e.boss) e.yaw += clamp(angd(e.yaw, Math.atan2(w.x, w.z)), -8 * dt, 8 * dt);
    else turn(7);
  };
  if (
    e.boss &&
    !e.rage &&
    !e.phases &&
    e.hp < e.max * 0.5 &&
    e.st !== 'charge' &&
    !(e.st === 'wind' && e.atk.kind === 'leap')
  ) {
    e.rage = 1;
    untele(e);
    e.st = 'roar';
    e.t = 0;
    sfx.roar();
    shake(0.7);
    banner(e.brk, '', 1.8);
    f.rageC = new THREE.Color(e.type === 'witch' ? 0x4a8a10 : 0xb03000);
    f.rageK = 0;
    kick(f, 'sq', -3.4);
    kick(f, 'ant', -4);
    ringFx(e.pos.x, e.pos.z, 9, RED, 0.9, 3);
    puff(90, e.pos.x, 1.5, e.pos.z, e.type === 'witch' ? 0x9fe04a : 0xff5a20, {
      spd: 8,
      up: 7,
      size: 1.1,
      life: 1.3,
    });
    if (d < 6 && d > 0.001)
      P.kn.set(((P.pos.x - e.pos.x) / d) * 15, 0, ((P.pos.z - e.pos.z) / d) * 15);
  }
  switch (e.st) {
    case 'spawn': {
      const q = Math.min(1, e.t / 0.5);
      f.g.scale.set(f.s * q, f.s * q * f.ty, f.s * q);
      if (q >= 1) e.st = e.squad ? 'camp' : 'idle';
      break;
    }
    case 'camp': {
      armB = null;
      e.yaw += angd(e.yaw, yawTo(e.pos, e.squad) + Math.sin(G.t * 0.5 + e.wait * 5) * 0.5) * 2 * dt;
      if ((d < 10.5 && los(e.pos, P.pos)) || d < 3.5) wake(e);
      break;
    }
    case 'alert':
      turn(9);
      arm = [0.3, -1.2];
      if (e.t > 0.65) {
        e.st = 'idle';
        e.cd = rnd(0.2, 0.8);
      }
      break;
    case 'roar':
      arm = [0, -2.2];
      if (e.t > 1.5) {
        e.st = 'idle';
        e.cd = 0.1;
      }
      break;
    case 'stun':
      e.t -= dt * 2;
      f.crouch = 0.8;
      if (randomStep() < 0.2) sparks(1, e.pos.x, f.s * 2, e.pos.z, 0xffe07a, { spd: 3 });
      if (e.t <= 0) {
        e.st = 'idle';
        e.cd = 0.4;
      }
      break;
    case 'flee': // runs from the hero and never fights again (the duel, when its Host dies without a Sever)
      e.yaw = to + Math.PI;
      vx = Math.sin(e.yaw) * e.spd * 1.3;
      vz = Math.cos(e.yaw) * e.spd * 1.3;
      break;
    case 'winded': {
      const q = e.t / e.restT;
      e.stam = e.stamMax * Math.min(1, q);
      arm = null;
      f.crouch = 0.86;
      k = 8;
      if (randomStep() < dt * 7)
        puff(1, e.pos.x, 1.7 * f.s, e.pos.z, 0xffffff, {
          spd: 0.8,
          up: 1,
          size: 0.3,
          life: 0.4,
          power: 0.5,
        });
      if (d < 4) {
        vx = -Math.sin(to) * e.spd * 0.22;
        vz = -Math.cos(to) * e.spd * 0.22;
      }
      turn(3);
      if (q >= 1) {
        e.stam = e.stamMax;
        e.st = 'idle';
        e.cd = rnd(0.05, 0.3);
      }
      break;
    }
    case 'idle': {
      e.wait += dt;
      const s = e.spd * slow;
      if (e.boss) {
        turn(5);
        const list =
          d < 5.2
            ? [...e.near, ...(e.rage ? e.rageNear : [])]
            : [
                ...e.far,
                ...(e.near.includes('combo1') && d < 8 ? ['combo1'] : []),
                ...(e.rage ? e.rageFar : []),
              ];
        if (e.cd <= 0 && P.st !== 'dead') {
          let n = pickOne(list);
          if (n === e.last) n = pickOne(list);
          if (d < (ATK[n].near ?? 30) + 1.4) {
            e.last = n;
            begin(e, n);
            break;
          }
        }
        const want = e.keep ? (d > e.keep + 2 ? 1 : d < e.keep - 3 ? -0.7 : 0) : d > 2.9 ? 1 : 0,
          sd = e.keep && !want ? 0.5 * e.side : 0;
        vx = (Math.sin(to) * want + Math.cos(to) * sd) * s * (d > 8 ? 1.35 : 1);
        vz = (Math.cos(to) * want - Math.sin(to) * sd) * s * (d > 8 ? 1.35 : 1);
        for (const q of props)
          if (q.pillar) {
            const dx = e.pos.x - q.x,
              dz = e.pos.z - q.z,
              l = Math.hypot(dx, dz);
            if (l < q.r + e.r + 1.3) {
              const c = vx * dz - vz * dx > 0 ? 1 : -1;
              vx += ((dz / l) * c * 0.9 + (dx / l) * 0.3) * s;
              vz += ((-dx / l) * c * 0.9 + (dz / l) * 0.3) * s;
            }
          }
        break;
      }
      const sight = e.fly || los(e.pos, P.pos);
      if (d > 37) {
        regroup(e);
        return;
      }
      if (e.mv === 'swarm') {
        const q = swarmIdle(e, dt, d, sight, s);
        vx = q.vx;
        vz = q.vz;
        break;
      }
      if (e.turn && e.back > 0) {
        e.back -= dt;
        vx = -Math.sin(to) * s * 1.15;
        vz = -Math.cos(to) * s * 1.15;
        turn(8);
      } else if (e.turn || e.mv !== 'free') {
        if (
          e.turn &&
          e.cd <= 0 &&
          sight &&
          P.st !== 'dead' &&
          (!SLOT.has(e.mv) || e.sd.slot === 'melee' || d < 3.2)
        ) {
          const l = e.atk0.filter(
            (n) =>
              d < ATK[n].near &&
              d > (ATK[n].min || 0) &&
              (ATK[n].kind !== 'mend' || heals(e)) &&
              !(ATK[n].cdn && G.t < (e.cdT?.[n] || 0)) &&
              !ATK[n].nolist,
          );
          if (l.length) {
            begin(e, l.includes('mend') && random() < 0.6 ? 'mend' : pickOne(l));
            break;
          }
        }
        if (e.mv !== 'free') {
          const q = steerIdle(e, dt, d, to, sight, s);
          vx = q.vx;
          vz = q.vz;
        } else {
          if (d > 1.9 || !sight) go(s * 1.1);
          else turn(8);
        }
      } else {
        // hold back: circle at a distance, guard up, watching
        const hold = e.keep || e.hold || 4.8;
        if (d > hold + 1.2 || (!sight && d > 3)) go(s * (d > 12 ? 1.2 : 1));
        else {
          turn(6);
          const c = e.side * s * 0.5,
            b = d < hold - 1 ? -0.6 * s : 0;
          vx = Math.cos(to) * c + Math.sin(to) * b;
          vz = -Math.sin(to) * c + Math.cos(to) * b;
          if (!e.fly && !open(e.pos.x + vx * 0.35, e.pos.z + vz * 0.35)) {
            e.side *= -1;
            vx = vz = 0;
          }
          if (randomStep() < dt * 0.25) e.side *= -1;
        }
      }
      // unstick: sidestep if pinned on a corner, vault back in if walled off entirely
      if ((e.jt = (e.jt || 0) - dt) <= 0) {
        const want = Math.hypot(vx, vz) > 1.5;
        if (want && e.jp && dist(e.pos, e.jp) < 0.45) {
          e.jig = 0.55;
          e.ja = rnd(TAU);
        }
        e.jp = e.pos.clone();
        e.jt = 0.8;
      }
      if (e.jig > 0) {
        e.jig -= dt;
        vx = Math.sin(e.ja) * s;
        vz = Math.cos(e.ja) * s;
      }
      if (!sight && steps(e.pos.x, e.pos.z) > 9999) {
        if ((e.lost = (e.lost || 0) + dt) > 3) {
          const c = campSpots(1, P.pos)[0];
          e.lost = 0;
          e.body.setTranslation({ x: c.x, y: e.off + 0.05, z: c.z }, true);
          puff(18, c.x, 0.5, c.z, 0xe8d9b0, { spd: 3, up: 3, size: 0.9, power: 0.5 });
        }
      } else e.lost = 0;
      break;
    }
    case 'wind': {
      const a = e.atk,
        w = windT(a) / slow,
        q = e.t / w;
      e.wq = Math.min(1, q); // how far the warning has run, and how long it lasts: puppets animate by these
      e.wt = w;
      if (a.dly && q > 0.8) {
        if (e.hl === undefined) e.hl = rnd(0.28, 0.55);
        if (e.hl > 0) {
          e.hl -= dt;
          e.t -= dt;
        }
      }
      if (a.dmg > 0) {
        const gl = (Math.sin(G.t * 26) * 0.5 + 0.5) * Math.min(1, q * 4) * (f.puppet ? 0.42 : 1); // a puppet says it with its body too
        if (pry(a)) f.m.emissive.setRGB(0.75 * gl, 0.55 * gl, 0.02 * gl);
        else f.m.emissive.setRGB(0.8 * gl, 0.04 * gl, 0);
        e.glow = 1;
      }
      if (q < 0.62) turn((a.next || a.sw === 'h' ? 6 : 4.4) * (e.mv === 'shield' ? 0.45 : 1));
      arm = SW[a.sw][0];
      k = 9;
      armB = null;
      if (a.sw === 's') arm = [2.4 + q * 1.5, 0];
      if (e.tele) {
        e.tele.material.uniforms.p.value = q;
        if (a.kind !== 'leap') {
          const h = a.ahead || 0;
          e.tele.position.x = e.pos.x + Math.sin(e.yaw) * h;
          e.tele.position.z = e.pos.z + Math.cos(e.yaw) * h;
          e.tele.rotation.y = e.yaw;
        }
      }
      if (a.step && q < 0.7 && d > 2.4) {
        vx = Math.sin(e.yaw) * a.step;
        vz = Math.cos(e.yaw) * a.step;
      }
      if (a.track && a.kind === 'leap' && q < 0.24) {
        S.leadPoint(P, 0.28, SO2);
        let tx = SO2.tx,
          tz = SO2.tz;
        const dd = Math.hypot(tx - e.from.x, tz - e.from.z);
        if (a.rng && dd > a.rng) {
          tx = e.from.x + ((tx - e.from.x) * a.rng) / dd;
          tz = e.from.z + ((tz - e.from.z) * a.rng) / dd;
        }
        if (open(tx, tz)) {
          e.to.set(tx, 0, tz);
          if (e.tele) {
            e.tele.position.x = tx;
            e.tele.position.z = tz;
          }
        }
      } // the landing marker follows you until the crouch ends, then it is locked
      if (a.kind === 'leap' && q > 0.3) {
        const u = (q - 0.3) / 0.7,
          y = Math.sin(Math.min(1, u) * Math.PI) * (e.atk.hgt ?? (e.atk.small ? 2.6 : 6));
        e.body.setTranslation(
          {
            x: e.from.x + (e.to.x - e.from.x) * u,
            y: e.off + 0.02 + y,
            z: e.from.z + (e.to.z - e.from.z) * u,
          },
          true,
        );
      }
      if (a.kind && a.kind !== 'leap' && randomStep() < 0.5)
        puff(
          1,
          e.pos.x + Math.sin(e.yaw) * 0.8,
          f.s * 1.9,
          e.pos.z + Math.cos(e.yaw) * 0.8,
          e.fxc || (e.type === 'witch' ? 0x9fe04a : 0xff7a30),
          { size: 0.7, life: 0.3, spread: 0.3 },
        );
      if (q >= 1) {
        if (a.kind === 'leap') e.pos.set(e.to.x, 0, e.to.z);
        strike(e);
      }
      break;
    }
    case 'charge': {
      const a = e.atk,
        s = a.len / a.charge;
      if (a.skid && e.ch) {
        if (!e.chOn) {
          e.chOn = 1;
          e.ch.start(e, P, {
            aim: 0,
            speed: Math.min(17, s),
            accel: 70,
            max: a.len,
            over: 2.2,
            brake: 20,
            stun: 1.3,
          });
        } // skidder: locked on a line, overshoots, a wall stuns it
        const o = SO.reset(),
          ph = e.ch.step(e, P, dt, o),
          sp = Math.hypot(o.vx, o.vz) || 1;
        vx = o.vx;
        vz = o.vz;
        arm = a.sw === 'v' ? SW.v[1] : SW.t[1];
        if (sp > 3) {
          puff(2, e.pos.x, 0.3, e.pos.z, 0xcdb58a, { size: 0.9, life: 0.4, power: 0.4 });
          mow(e.pos.x, e.pos.z, 1);
        }
        if (ph === 'run' && !e.hitP && d < e.r + 0.4 + a.w * 0.35) {
          e.hitP = true;
          hurt(D(e, a.dmg), e, 0, 12);
          if (e.st === 'stun' || e.dead) return;
        }
        let crash = e.ch.hitWall;
        for (const q of [...props])
          if (dist(q, e.pos) < q.r + e.r + 0.4) {
            if (!q.pillar) breakProp(q, { x: vx / sp, z: vz / sp });
            else if (ph === 'run') crash = true;
          }
        if (crash) {
          e.chOn = 0;
          e.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          sfx.slam();
          shake(0.5);
          puff(24, e.pos.x + Math.sin(e.yaw), 1, e.pos.z + Math.cos(e.yaw), 0xcfc2a4, {
            spd: 5,
            size: 1.2,
            power: 0.4,
          });
          stun(e, 3);
          num(e.pos.x, 4, e.pos.z, 'Staggered', '#ffd97a', 28);
          return;
        }
        if (ph === 'done') {
          e.chOn = 0;
          e.st = 'act';
          e.t = 0;
        }
        break;
      }
      arm = a.sw === 'v' ? SW.v[1] : SW.t[1];
      vx = Math.sin(e.yaw) * s;
      vz = Math.cos(e.yaw) * s;
      puff(2, e.pos.x, 0.3, e.pos.z, 0xcdb58a, { size: 0.9, life: 0.4, power: 0.4 });
      mow(e.pos.x, e.pos.z, 1);
      if (!e.hitP && d < e.r + 0.4 + a.w * 0.35) {
        e.hitP = true;
        hurt(D(e, a.dmg), e, a.np ? 0 : 1, 12);
        if (e.st === 'stun' || e.dead) return;
      }
      for (const q of [...props])
        if (dist(q, e.pos) < q.r + e.r + 0.4) {
          if (!q.pillar) breakProp(q, { x: vx / s, z: vz / s });
          else if (e.boss || e.ram) {
            breakProp(q, { x: vx / s, z: vz / s });
            stun(e, 2.8);
            num(e.pos.x, 4, e.pos.z, 'Staggered', '#ffd97a', 30);
            return;
          }
        }
      if (e.ram && solid(e.pos.x + Math.sin(e.yaw) * 1.4, e.pos.z + Math.cos(e.yaw) * 1.4)) {
        sfx.slam();
        shake(0.5);
        puff(24, e.pos.x + Math.sin(e.yaw), 1, e.pos.z + Math.cos(e.yaw), 0xcfc2a4, {
          spd: 5,
          size: 1.2,
          power: 0.4,
        });
        stun(e, 3);
        num(e.pos.x, 4, e.pos.z, 'Staggered', '#ffd97a', 28);
        return;
      }
      if (e.t > a.charge) {
        e.st = 'act';
        e.t = 0;
      }
      break;
    }
    case 'dive': {
      const o = SO.reset(),
        w = e.sw;
      w.step(e, P, dt, o);
      arm = SW.t[1];
      if (o.setPos) {
        e.body.setTranslation({ x: o.px, y: e.off + 0.02 + o.y, z: o.pz }, true);
        e.pos.set(o.px, 0, o.pz);
      }
      e.hy = o.y;
      if (o.vx || o.vz) e.yaw = Math.atan2(o.vx, o.vz);
      if (e.tele) e.tele.material.uniforms.p.value = w.k;
      if (w.hot) {
        puff(1, e.pos.x, e.off + o.y, e.pos.z, 0xff5a3a, { spd: 0.5, size: 0.5, life: 0.3 });
        if (!e.hitP && d < e.r + 0.7) {
          e.hitP = true;
          hurt(D(e, ATK.swoop.dmg), e, 0, 7);
        }
      }
      if (w.ph !== 'dive') {
        untele(e);
        e.st = 'idle';
        endTurn(e);
      }
      break;
    }
    case 'xact': {
      const a = e.atk,
        v = { x: 0, z: 0, arm: SW.c[1] };
      if (MOVE[a.x].run(e, dt, v) && e.st === 'xact') {
        e.st = 'act';
        e.t = 0;
      }
      vx = v.x;
      vz = v.z;
      arm = v.arm;
      armB = null;
      k = 20;
      break;
    }
    case 'act': {
      const a = e.atk;
      armB = null;
      arm = a.shape || ['leap', 'waves', 'thorns', 'lob'].includes(a.kind) ? SW[a.sw][1] : SW.c[1];
      k = 30;
      if (e.shots > 0) {
        turn(5);
        if (e.t > 0.17) {
          e.t = 0;
          e.shots--;
          S.leadAim(e.pos.x, e.pos.z, P.pos.x, P.pos.z, P.vx, P.vz, 10.5, SO2, 0.5);
          orb(e, SO2.face, D(e, a.dmg));
        }
      } else if (e.t > 0.2 + a.rec / slow) {
        if (a.next && P.st !== 'dead' && (a.next !== 'late' || random() < 0.7)) begin(e, a.next);
        else {
          e.st = 'idle';
          if (e.boss) e.cd = rnd(0.3, 0.9) * (e.rage ? 0.65 : 1);
          else endTurn(e);
        }
      }
      break;
    }
  }
  if (e.dead) return; // a parry can kill the attacker mid-swing
  if (
    !e.boss &&
    e.sd &&
    !e.stz &&
    (e.st === 'idle' || e.st === 'winded' || e.st === 'alert' || e.st === 'stun')
  ) {
    SO.reset();
    SO.vx = vx;
    SO.vz = vz;
    S.separate(e, hash, SO, e.slime && e.f.s < 0.5 ? 0.3 : 0.7, 5.5);
    vx = SO.vx;
    vz = SO.vz;
  } // legacy movers still keep their distance
  if (e.turn && e.sd && e.st !== 'idle') {
    const i = slots.M.idx(e);
    if (i >= 0) slots.M.seen[i] = slots.t;
  } // an attacker keeps its slot while it swings
  if (e.slime && (e.st === 'idle' || e.st === 'winded' || e.st === 'alert')) {
    const h = hopMul(e, dt, vx, vz);
    vx *= h;
    vz *= h;
  }
  if (e.sd) {
    e.sd.vx = vx;
    e.sd.vz = vz;
    e.sd.speed = Math.hypot(vx, vz);
  }
  e.kn.multiplyScalar(Math.exp(-7 * dt));
  const lv = e.body.linvel();
  if (e.st === 'wind' && e.atk.kind === 'leap' && e.t / (windT(e.atk) / slow) > 0.3)
    e.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  else
    e.body.setLinvel(
      {
        x: vx + e.kn.x,
        y: e.fly ? (e.off + 0.02 + (e.hy || 0) - p.y) * 8 : Math.min(lv.y, 2),
        z: vz + e.kn.z,
      },
      true,
    );
  f.g.position.copy(e.pos);
  f.g.rotation.y = e.yaw;
  f.vx = vx;
  f.vz = vz;
  f.look = e.st === 'camp' || e.st === 'stun' ? null : yawTo(e.pos, P.pos);
  if (e.st !== 'wind' && e.glow) {
    e.glow = 0;
    f.m.emissive.setRGB(0, 0, 0);
  }
  if (e.mkAnim) e.mkAnim(e, dt, vx, vz);
  else pose(f, Math.hypot(vx, vz), dt, arm, k, armB);
  if (!e.mkAnim)
    f.b.rotation.x = damp(
      f.b.rotation.x,
      e.st === 'stun'
        ? 0.3
        : e.st === 'winded'
          ? 0.2 + Math.sin(G.t * 9) * 0.07
          : e.st === 'charge'
            ? 0.4
            : 0,
      10,
      dt,
    );
  e.mkPost?.(e, dt);
  if (f.rageC && f.rageK < 1) {
    f.rageK = Math.min(1, f.rageK + dt * 1.4);
    const k = f.rageK,
      s = k * k * (3 - 2 * k);
    f.wm.emissive.copy(f.rageC).multiplyScalar(s + Math.sin(k * Math.PI) * 0.9);
  } // a boss's rage swells in over ~.7 s with a flare, instead of popping on
  if (e.bar) {
    const v = e.st !== 'spawn',
      w =
        e.type === 'warden' || e.type === 'bear'
          ? 2.2
          : e.type === 'brute' || e.type === 'duelist'
            ? 1.7
            : e.pool === 'light'
              ? 0.8
              : 1.15,
      y = e.hg
        ? e.hg * f.s * (f.ty || 1) + 0.3
        : (e.type === 'thistle' || f.wing ? 2.35 : f.quad ? (e.type === 'bear' ? 1 : 1.25) : 2.15) *
            f.s *
            (f.ty || 1) +
          0.3;
    e.bar.visible = e.bb.visible = v;
    e.sb.visible = v && e.st !== 'camp' && (e.post > 0.5 || e.broke > 0);
    e.sb.position.set(e.pos.x, y - 0.075, e.pos.z);
    e.sb.scale.set(Math.max(0.01, (w * e.post) / e.pmax), 0.03, 1);
    e.bb.position.set(e.pos.x, y, e.pos.z);
    e.bar.position.copy(e.bb.position);
    e.bb.scale.set(w + 0.05, 0.17, 1);
    e.bar.position.y += 0.012;
    e.bar.scale.set(Math.max(0.01, (w * e.hp) / e.max), 0.075, 1);
    let bk = null,
      bv = 0;
    for (const q in e.bu || {})
      if (e.bu[q] > bv) {
        bv = e.bu[q];
        bk = q;
      }
    e.ub.visible = v && bv > 4;
    if (bk) {
      e.ub.material.color.set(STATUS[bk].color);
      e.ub.position.set(e.pos.x, y + 0.24, e.pos.z);
      e.ub.scale.set(Math.max(0.01, (w * bv) / 100), 0.08, 1);
    }
  }
  postFx(e);
}

export { untele, windT };
