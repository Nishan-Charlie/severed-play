// Hits, damage, projectiles and pickups shared by heroes and enemies
import {
  THREE,
  scene,
  V,
  TAU,
  rnd,
  clamp,
  angd,
  dist,
  yawTo,
  TEAL,
  RED,
  mesh,
  toon,
  inked,
} from '../core/core.js';
import { puff, sparks, arcFx, cutFx, ringFx, kill, sfx } from '../effects/fx.js';
import { G, P, L, S, has, emit, shake, hitstop, slowmo, gainAura, dealt } from '../core/state.js';
import {
  solid,
  los,
  props,
  debris,
  breakProp,
  mow,
  blast,
  addDebris,
  world,
  drops,
} from '../world/world.js';
import { num, banner, auraFly } from '../ui/ui.js';
import { THROWN, react } from '../animation/models.js';
import { ragdoll } from '../animation/ragdoll.js';
import { omen } from './charms.js';
import { note } from '../progression/progress.js';
import { ach } from '../progression/achievements.js';
import { build, cursedDeath } from './status.js';
import { scaling } from '../player/weapons.js';
import { spill } from '../run/loot.js';
import { stir } from '../world/air.js';
import { stun, wake, foeDied, chip, weak, sever } from '../enemies/enemies.js';
import { bus } from '../core/events.js';
{
  const o = ach.note;
  ach.note = (k, d) => {
    o(k, d);
    if (k === 'parry') bus.emit('parry', d);
  };
} // the player's parries reach the event bus
const COAT = { bleed: 'bleedE', frost: 'rimeE', poison: 'venomE', curse: 'hexE' };
export const flashes = [0, 1, 2].map(() => {
  const l = new THREE.PointLight(TEAL, 0, 15, 1.6);
  scene.add(l);
  return l;
});
let fi = 0;
export function flash(x, y, z, color, power = 60) {
  const l = flashes[fi++ % 3];
  l.position.set(x, y, z);
  l.color.set(color);
  l.intensity = Math.min(16, power * 0.13);
}
export const inside = (s, x, z, yaw, p, pr) => {
  const dx = p.x - x,
    dz = p.z - z,
    d = Math.hypot(dx, dz);
  if (s.shape === 'line') {
    const f = dx * Math.sin(yaw) + dz * Math.cos(yaw),
      q = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    return f > -0.6 && f < s.len + pr * 0.6 && Math.abs(q) < s.w / 2 + pr * 0.6;
  }
  return (
    d < s.r + pr * 0.6 &&
    (s.shape !== 'arc' ||
      d < 0.8 ||
      Math.abs(angd(yaw, Math.atan2(dx, dz))) < s.a / 2 + (pr * 0.5) / d)
  );
};
export const foes = () => L.enemies.filter((e) => !e.dead && e.st !== 'spawn' && !(e.ghost > 0)); // a phased-out wraith cannot be targeted
export function near(x, z, r, sight = true) {
  return foes().filter(
    (e) => Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.r && (!sight || los({ x, z }, e.pos)),
  );
}
export const power = () =>
  scaling() *
  (P.ail.curse > 0 ? 0.7 : 1) *
  (1 + 0.15 * has('might')) *
  (1 + Math.min(0.3, (P.streak || 0) * 0.02)) *
  (has('glass') ? 1.8 : 1) *
  (has('wrath') ? 1.45 : 1) *
  (G.buff?.dmg || 1) *
  (P.mdmg || 1);
export function heal(n, show) {
  if (P.hp <= 0) return;
  if (P.ail.disease > 0) n *= 0.5;
  P.hp = Math.min(P.max, P.hp + n);
  if (show) num(P.pos.x, 2.2, P.pos.z, '+' + Math.round(n), '#7fd36b', 20);
}

// Raw damage. Use hit() for anything the player swings or shoots.
export function damage(e, n, o = {}) {
  if (e.dead) return;
  if (!o.raw) n *= power();
  if (e.brittle > 0 && !o.fatal) n *= 1.2;
  if (!o.raw && (has('luck') || P.mcrit) && Math.random() < 0.1 * has('luck') + (P.mcrit || 0)) {
    n *= 2;
    o = { ...o, big: 1 };
  }
  if (e.elite === 'armoured' && !o.big && !o.heavy && !o.raw) n *= 0.55;
  if (e.st === 'stun') n *= 1.35;
  else if (e.st === 'winded') n *= 1.2;
  e.hp -= n;
  if (!o.tint) e.f.fl = 0.09;
  dealt(n);
  num(
    e.pos.x,
    e.pos.y + (e.boss ? 3.4 : 2.1 * e.f.s * (e.f.ty || 1)),
    e.pos.z,
    Math.max(1, Math.round(n)),
    typeof o.color === 'string' ? o.color : o.big ? '#4fe0d2' : '#fff6df',
    o.big ? clamp(22 + n / 8, 24, 46) : 19,
  );
  wake(e);
  emit('damage', e, n);
  P.hero.onDamage?.(e, n);
  if (e.hp <= 0) die(e);
}
// Returns false if a raised shield stopped it.
export function hit(e, n, dir, o = {}) {
  if (e.dead || e.st === 'spawn') return false;
  if (e.mkGuard?.(e, dir, o)) return false; // a boss dodging or countering (enemies.js)
  // wind: every gust stirs the world's wind; enemies weak to wind take half again as much, fly further, and flyers drop out of the air
  if (o.wind) {
    stir(0.75);
    if (e.vuln === 'wind') {
      n *= 1.5;
      o = { ...o, kb: (o.kb ?? 5) * 1.6, pierceGuard: 1 };
      if (e.f.wing && !e.boss) o.stun = Math.max(o.stun || 0, 0.9);
      weak(e);
    }
  }
  if (
    e.guard &&
    !o.pierceGuard &&
    ['idle', 'camp', 'alert'].includes(e.st) &&
    Math.abs(angd(e.yaw, dir + Math.PI)) < 1.15
  ) {
    if (!o.heavy) {
      sparks(12, e.pos.x + Math.sin(e.yaw) * 0.6, 1.1, e.pos.z + Math.cos(e.yaw) * 0.6, 0xffd9a0, {
        spd: 9,
      });
      sfx.parry(0.3);
      num(e.pos.x, 2.4, e.pos.z, 'Blocked', '#e8d5a8', 18);
      wake(e);
      chip(e, 7);
      e.kn.set(Math.sin(dir) * 3, 0, Math.cos(dir) * 3);
      return false;
    }
    num(e.pos.x, 2.6, e.pos.z, 'Guard broken', '#ffd97a', 22);
    stun(e, 1.9);
  }
  if (
    e.broke > 0 &&
    !o.dot &&
    !e.sevd &&
    (P.st === 'light' || P.st === 'heavy' || G.t - (P.lhT || -9) < 0.6)
  )
    sever(e, dir);
  if (P.rip > 0 && P.act) {
    P.ripA = P.act;
    P.rip = 0;
    num(P.pos.x, 2.7, P.pos.z, 'Riposte!', '#ffd35a', 28);
    ringFx(P.pos.x, P.pos.z, 2.4, 0xffd35a, 0.35);
  }
  if (P.act && P.ripA === P.act) n *= 2;
  sparks(10, e.pos.x, 1.1 * e.f.s, e.pos.z, o.color || TEAL, { dir, cone: 0.7, spd: 11 });
  sparks(4, e.pos.x, 1.1 * e.f.s, e.pos.z, 0xffffff, { dir, cone: 0.5, spd: 7 });
  sfx.hit();
  const bonk = has('bonk') && (o.heavy || o.stun);
  if (bonk) {
    sfx.pop();
    num(e.pos.x, 2.5 * e.f.s, e.pos.z, 'BONK!', '#ffe07a', 24);
  }
  if (!e.boss) {
    const k = ((o.kb ?? 5) * (bonk ? 2 : 1)) / (e.mass || 1);
    e.kn.set(Math.sin(dir) * k, 0, Math.cos(dir) * k);
  }
  react(e.f, dir, (o.heavy || o.stun ? 1.4 : 0.8) * (e.boss ? 0.4 : 1) * (bonk ? 1.6 : 1));
  chip(
    e,
    (o.heavy ? 22 : P.st === 'special' ? 12 : 3) *
      (e.guard && Math.abs(angd(e.yaw, dir + Math.PI)) >= 1.15 ? 2.2 : 1),
  );
  if (o.stun && !e.boss) stun(e, o.stun * (P.mstun || 1));
  damage(e, n, o);
  if (!e.dead) {
    for (const [k, v] of o.st || []) build(e, k, v);
    for (const k in COAT) if (has(COAT[k]) && !e.dead) build(e, k, (o.dot ? 0 : 9) * has(COAT[k]));
  }
  return true;
}
// Swing test: damages foes in sight, breaks jars, cuts grass, throws debris
export function sweep(shape, yaw, fn, at = P.pos) {
  let n = 0;
  for (const e of foes())
    if (inside(shape, at.x, at.z, yaw, e.pos, e.r) && los(at, e.pos)) {
      fn(e);
      n++;
    }
  for (const p of [...props])
    if (!p.pillar && inside(shape, at.x, at.z, yaw, p, p.r))
      breakProp(p, { x: Math.sin(yaw), z: Math.cos(yaw) });
  mow(at.x, at.z, shape.r || shape.len, (x, z) => inside(shape, at.x, at.z, yaw, { x, z }, 0));
  for (const d of debris) {
    const t = d.body.translation(),
      m = d.body.mass();
    if (inside(shape, at.x, at.z, yaw, t, 0.2))
      d.body.applyImpulse({ x: Math.sin(yaw) * 5 * m, y: 2 * m, z: Math.cos(yaw) * 5 * m }, true);
  }
  if (n) {
    hitstop(0.035);
    shake(0.12);
  }
  return n;
}
export function burst(x, z, r, n, color, o = {}) {
  puff(20, x, 0.8, z, color, { spd: r * 2, up: 4, size: 0.9, life: 0.45, power: 0.45 });
  sparks(26, x, 0.7, z, color, { spd: 12 });
  ringFx(x, z, r, color, 0.45);
  flash(x, 1.6, z, color, 90);
  blast(x, z, r, 8);
  mow(x, z, r * 0.8);
  shake(0.3);
  sfx.boom(1);
  for (const e of near(x, z, r))
    hit(e, n, yawTo({ x, z }, e.pos), { kb: 8, color, pierceGuard: 1, ...o });
}
const tm = toon(0xffffff, { vertexColors: true, side: 2 }),
  tg = {};
export const thrown = (k, s = 1) => {
  const m = inked(tg[k] || (tg[k] = THROWN[k]()), tm);
  m.scale.setScalar(s);
  return m;
};
const ball = new THREE.IcosahedronGeometry(1, 1),
  ballMat = {};
const getBallMat = (c) =>
  ballMat[c] ||
  (ballMat[c] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) }));
/* Player projectile. o: x,z,yaw,v,life,r,dmg,color,size,mesh,pierce,home,bounce,hit(e),end(pos,why),opts */
export function shoot(o) {
  const m = o.mesh || new THREE.Mesh(ball, getBallMat(o.color));
  if (!o.mesh) m.scale.setScalar(o.size || 0.16);
  const q = m.position;
  q.set(o.x + Math.sin(o.yaw) * 0.6, o.y || 1.05, o.z + Math.cos(o.yaw) * 0.6);
  m.rotation.set(0, o.yaw, 0);
  scene.add(m);
  let t = 0,
    yaw = o.yaw,
    done = null;
  const seen = new Set();
  if (solid(q.x, q.z)) {
    q.x = o.x;
    q.z = o.z;
  }
  L.haz.push({
    end() {
      if (!o.keep || !done) m.removeFromParent();
    },
    u(dt) {
      t += dt;
      if (o.home) {
        let b = null,
          bd = 9;
        for (const e of foes()) {
          const d = dist(e.pos, q);
          if (d < bd && !seen.has(e) && Math.abs(angd(yaw, yawTo(q, e.pos))) < 1.2) {
            b = e;
            bd = d;
          }
        }
        if (b) yaw += clamp(angd(yaw, yawTo(q, b.pos)), -o.home * dt, o.home * dt);
        m.rotation.y = yaw;
      }
      if (o.spin) m.rotation.y += o.spin * dt;
      let left = o.v * dt;
      while (left > 0 && !done) {
        const s = Math.min(0.35, left);
        left -= s;
        q.x += Math.sin(yaw) * s;
        q.z += Math.cos(yaw) * s;
        if (solid(q.x, q.z)) {
          q.x -= Math.sin(yaw) * s;
          q.z -= Math.cos(yaw) * s;
          const p = props.find((p) => p.pillar && dist(p, q) < p.r + 0.6);
          done = 'wall';
          break;
        }
        const j = props.find((p) => !p.pillar && dist(p, q) < p.r + 0.2);
        if (j) {
          breakProp(j, { x: Math.sin(yaw), z: Math.cos(yaw) });
          if (!o.pierce) done = 'jar';
        }
        for (const e of foes())
          if (!seen.has(e) && dist(e.pos, q) < e.r + (o.r || 0.25)) {
            seen.add(e);
            const ok = o.opts?.silent ? true : hit(e, o.dmg, yaw, { color: o.color, ...o.opts });
            o.hit?.(e, ok);
            if (!o.pierce || !ok) {
              if (o.bounce-- > 0) {
                const nx = foes()
                  .filter((x) => !seen.has(x) && dist(x.pos, q) < 9 && los(q, x.pos))
                  .sort((a, b) => dist(a.pos, q) - dist(b.pos, q))[0];
                if (nx) {
                  yaw = yawTo(q, nx.pos);
                  m.rotation.y = yaw;
                  left = 0;
                  break;
                }
              }
              done = e;
              break;
            }
          }
      }
      if (o.trail !== false)
        puff(1, q.x, q.y, q.z, o.color, {
          spd: 0.3,
          up: 0.3,
          size: (o.size || 0.16) * 2.4,
          life: 0.25,
          spread: 0.05,
        });
      if (t > o.life) done = done || 'far';
      if (done) {
        o.end?.(q, done, m, yaw);
        if (!o.mesh) sparks(6, q.x, q.y, q.z, o.color, { spd: 6 });
      }
      return !!done;
    },
  });
}
// Flies out, turns, and cuts again on the way back to the player
export function boomerang(m, { dmg, color, yaw = P.yaw, r = 0.7, v = 26, time = 0.55 }) {
  const q = m.position;
  q.set(P.pos.x, 1, P.pos.z);
  scene.add(m);
  let t = 0,
    out = true,
    seen = new Set();
  L.haz.push({
    end() {
      m.removeFromParent();
    },
    u(dt) {
      t += dt;
      m.rotation.y += 16 * dt;
      const s = out ? v * (1 - t / (time * 1.4)) : 8 + t * 20,
        y = out ? yaw : yawTo(q, P.pos);
      if (out && (t > time || solid(q.x + Math.sin(y) * 0.6, q.z + Math.cos(y) * 0.6))) {
        out = false;
        t = 0;
        seen = new Set();
        return false;
      }
      q.x += Math.sin(y) * s * dt;
      q.z += Math.cos(y) * s * dt;
      puff(1, q.x, 1, q.z, color, { size: 0.4, life: 0.2, spd: 0.2 });
      for (const e of foes())
        if (!seen.has(e) && dist(e.pos, q) < e.r + r) {
          seen.add(e);
          hit(e, dmg, y, { color, kb: 3 });
        }
      return (!out && dist(q, P.pos) < 0.8) || t > 3;
    },
  });
}
export function bolt(a, b, color = 0xbfe0ff) {
  let p = V(a.x, 1.3, a.z);
  for (let i = 1; i <= 6; i++) {
    const q = V(a.x + ((b.x - a.x) * i) / 6, 1.3, a.z + ((b.z - a.z) * i) / 6);
    if (i < 6) q.add(V(rnd(-0.5, 0.5), rnd(-0.4, 0.6), rnd(-0.5, 0.5)));
    const l = p.distanceTo(q);
    cutFx(
      (p.x + q.x) / 2,
      (p.y + q.y) / 2,
      (p.z + q.z) / 2,
      l,
      color,
      yawTo(p, q),
      -Math.asin((q.y - p.y) / (l || 1)),
      0.32,
    );
    p = q;
  }
  flash(b.x, 1.6, b.z, color, 80);
}
const QUIPS = [
  'Ow. Rude.',
  'I had a family!',
  'Tell my gourd...',
  'My knees!',
  'Should’ve stayed in camp',
  'Not the face!',
  'Wait, timeout!',
  'Not in the contract',
];
export function die(e) {
  if (e.dead) return;
  e.dead = true;
  G.kills++;
  P.streak = (P.streak || 0) + 1;
  P.streakT = 4.5;
  {
    const a = gainAura(
      (e.boss ? 150 + G.round * 20 : 2 + 5 * (e.cost || 1)) *
        (1 + 0.05 * (G.round - 1)) *
        (1 + Math.min(1.5, (P.streak - 1) * 0.1)) *
        (e.elite ? 2 : 1) *
        (G.buff?.aura || 1) *
        (P.maura || 1),
    );
    auraFly(e.pos.x, 1.3 * e.f.s, e.pos.z, a);
  }
  /* tougher foes (higher cost) leave more; fast kill chains (Momentum) and elites multiply it */ if (
    P.streak >= 5 &&
    P.streak % 5 === 0
  ) {
    num(P.pos.x, 2.9, P.pos.z, `×${P.streak} Momentum`, '#ffe07a', 22);
    sfx.pick();
  }
  if (has('drama') || Math.random() < 0.18)
    num(e.pos.x, 2.7 * e.f.s, e.pos.z, QUIPS[(Math.random() * QUIPS.length) | 0], '#f3e6c6', 17);
  const d = V(e.pos.x - P.pos.x, 0, e.pos.z - P.pos.z).normalize(),
    bb = new THREE.Box3(),
    c = V(),
    z = V();
  e.f.g.updateMatrixWorld(true);
  e.f.m.emissive.setRGB(0, 0, 0);
  const big =
    (e.sevd ? 1.6 : 0) +
    (e.pos.y > 0.4 || e.body.translation().y > e.off + 0.4 ? 1.2 : 0) +
    (has('drama') ? 1 : 0); // Sever, a launch or Drama throw the body harder
  if (
    e.boss ||
    !ragdoll(e.f, { dir: Math.atan2(d.x, d.z), power: 1 + big + Math.min(1.2, e.kn.length() / 10) })
  ) {
    if (e.f.cape) e.f.cape.removeFromParent();
    for (const m of e.f.parts) {
      m.geometry.computeBoundingBox();
      bb.copy(m.geometry.boundingBox);
      scene.attach(m);
      const s = m.scale.x;
      bb.getCenter(c).multiplyScalar(s);
      bb.getSize(z).multiplyScalar(s * 0.42);
      addDebris(
        m,
        z,
        V(
          d.x * rnd(2, 7) + rnd(-2, 2),
          has('drama') ? rnd(7, 14) : rnd(3, 8),
          d.z * rnd(2, 7) + rnd(-2, 2),
        ),
        e.boss ? 12 : 4,
        c.clone(),
      );
    }
  }
  foeDied(e);
  puff(26, e.pos.x, 1, e.pos.z, 0xe8d9b0, { spd: 4, up: 4, size: 1, power: 0.6 });
  sparks(18, e.pos.x, 1.1, e.pos.z, 0xffd9a0, { spd: 10 });
  if (Math.random() < (e.elite ? 0.8 : 0.13)) drops.soul(e.pos.x, e.pos.z, e.elite ? 16 : 8);
  emit('kill', e);
  P.hero.onKill?.(e);
  omen(e);
  cursedDeath(e);
  if (e.boss) spill(e.pos.x, e.pos.z + 2, 0.35, true);
  note((s) => {
    s.kills++;
    s.foes = s.foes || {};
    s.foes[e.type] = (s.foes[e.type] || 0) + 1;
    if (e.boss) s.bosses[e.type] = (s.bosses[e.type] || 0) + 1;
  });
  ach.note('kill', e);
  if (e.boss) bus.emit('boss-down', e);
  if (e.boss) {
    slowmo(0.18, 1.6);
    shake(1);
    sfx.slam();
    sfx.roar();
    flash(e.pos.x, 2, e.pos.z, 0xffffff, 300);
    for (const h of L.haz) h.end();
    L.haz.length = 0;
    drops.soul(e.pos.x - 1, e.pos.z, 30);
    drops.soul(e.pos.x + 1, e.pos.z, 30);
  }
}
drops.soul = (x, z, n) => {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.7, 0.5) }),
  );
  m.position.set(x, 0.8, z);
  scene.add(m);
  L.souls.push({ m, heal: n, t: 0 });
};
