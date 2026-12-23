// Kael: arrows stay where they land, and threads between them cut
import { THREE, scene, rnd, dist, yawTo, TEAL, inked, toon } from '../core/core.js';
import { ARROW } from '../animation/models.js';
import { puff, sparks, cutFx, sfx } from '../effects/fx.js';
import { G, P, L, has, shake, hitstop } from '../core/state.js';
import { hit, shoot, thrown, foes } from '../combat/combat.js';
import { breakProp, props, mow } from '../world/world.js';
import { num } from '../ui/ui.js';
const OR = 0xffa040,
  g = ARROW(),
  am = toon(0xffffff, { vertexColors: true });
let stuck = [],
  air = 0;
const max = () => 8 + 4 * has('quiver');
const mk = () => {
  const m = inked(g, am);
  m.scale.setScalar(1.15);
  return m;
};
function stick(m, q, yaw, e) {
  air--;
  m.position.set(q.x, q.y, q.z);
  m.rotation.set(e && e.f ? 0 : 0.35, yaw, 0, 'YXZ');
  if (!m.parent) scene.add(m);
  stuck.push({
    m,
    yaw,
    e: e && e.f ? e : null,
    ox: e && e.pos ? q.x - e.pos.x : 0,
    oz: e && e.pos ? q.z - e.pos.z : 0,
    t: 0,
  });
}
function loose(yaw, o) {
  P.ammo--;
  air++;
  const m = mk();
  shoot({
    x: P.pos.x,
    z: P.pos.z,
    yaw,
    v: 34,
    life: 0.75,
    dmg: 16,
    color: OR,
    mesh: m,
    keep: 1,
    home: has('hunt') ? 5 : 0,
    end: (q, why, mm, y) => stick(mm, q, y, why),
    ...o,
  });
}
export default {
  id: 'kael',
  name: 'Kael',
  title: 'the Threadbinder',
  weapon: 'Recurve bow',
  hp: 90,
  spd: 7,
  level: 'Tricky',
  color: OR,
  ranged: 1,
  story:
    'He carries eight arrows because eight is all the thread will hold. He has never needed a ninth, and he would like you to stop asking.',
  slots: {
    light: ['arrow', 'Loose', 'A quick arrow that stays where it lands.'],
    heavy: ['pierce', 'Full draw', 'Pierces everything in line and pins it in place.'],
    special: ['thread', 'Pull', 'Threads between your arrows cut, and the arrows return.'],
    throw: ['star', 'Three stars', 'A fan of three throwing stars. Close up, all three hit.'],
  },
  stats: { vig: 9, end: 12, str: 9, dex: 14, int: 9, arc: 11 },
  grades: { dex: 'B', str: 'E' },
  cost: { light: 7, heavy: 20, special: 12 },
  badge: { light: () => (P.using ? '' : P.ammo), special: () => stuck.length || '' },
  reset() {
    stuck.forEach((s) => s.m.removeFromParent());
    stuck = [];
    air = 0;
    P.ammo = max();
  },
  ready(a) {
    if (a === 'special') return stuck.length > 0;
    if (P.ammo > 0) return true;
    if (!stuck.length && air <= 0) {
      P.ammo = max();
      return true;
    }
    num(P.pos.x, 2.4, P.pos.z, 'No arrows', '#f1ead8', 20);
    return false;
  },
  tick(dt) {
    if (!L.haz.length) {
      air = 0;
      P.ammo = max() - stuck.length;
    }
    for (const s of [...stuck]) {
      s.t += dt;
      if (s.e) {
        if (s.e.dead) {
          s.e = null;
          s.m.position.y = 0.5;
          s.m.rotation.x = 0.9;
        } else {
          s.m.position.x = s.e.pos.x + s.ox;
          s.m.position.z = s.e.pos.z + s.oz;
        }
      } else if (s.t > 0.4 && dist(s.m.position, P.pos) < 1.3) {
        stuck.splice(stuck.indexOf(s), 1);
        s.m.removeFromParent();
        P.ammo++;
        sfx.click();
      }
    }
  },
  light() {
    return {
      dur: 0.3,
      at: [0.1],
      cancel: 0.22,
      arm: () => [-0.5, 0.05],
      armB: () => [0.12, 0.02],
      k: 34,
      mv: 0.7,
      fn() {
        sfx.cut();
        loose(P.yaw);
      },
    };
  },
  heavy() {
    return {
      dur: 0.8,
      at: [0.58],
      arm: (t) => [-0.5, t < 0.58 ? 0.02 : 0.3],
      armB: () => [0.12, 0.02],
      k: 26,
      mv: 0.2,
      step() {
        if (P.t < 0.58)
          puff(1, P.pos.x + Math.sin(P.yaw) * 0.8, 1.1, P.pos.z + Math.cos(P.yaw) * 0.8, OR, {
            size: 0.3 + P.t,
            life: 0.2,
            spd: 0.2,
          });
      },
      fn() {
        sfx.dash();
        shake(0.2);
        const f = (o) =>
          loose(P.yaw + o, {
            v: 46,
            dmg: 48,
            pierce: 1,
            home: 0,
            r: 0.45,
            opts: { heavy: 1, stun: 1.6, kb: 2 },
          });
        f(0);
        if (has('split')) for (const o of [-0.16, 0.16]) if (P.ammo > 0) f(o);
      },
    };
  },
  special() {
    sfx.dash();
    hitstop(0.04);
    shake(0.25);
    const pts = [
        ...stuck.map((s) => ({ x: s.m.position.x, z: s.m.position.z })),
        { x: P.pos.x, z: P.pos.z },
      ],
      D = 22 * (has('barbed') ? 1.6 : 1);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        l = dist(a, b);
      if (l < 0.3) continue;
      cutFx((a.x + b.x) / 2, 1, (a.z + b.z) / 2, l, OR, yawTo(a, b), 0, 0.45);
      for (let k = 0; k < l; k += 1.2)
        mow(a.x + ((b.x - a.x) * k) / l, a.z + ((b.z - a.z) * k) / l, 0.7);
      const near = (p, r) => {
        const u = Math.max(
          0,
          Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (l * l)),
        );
        return Math.hypot(p.x - a.x - (b.x - a.x) * u, p.z - a.z - (b.z - a.z) * u) < r;
      };
      for (const e of foes())
        if (near(e.pos, e.r + 0.45))
          hit(e, D, yawTo(a, b), {
            color: OR,
            kb: 2,
            pierceGuard: 1,
            big: 1,
            stun: has('snare') ? 1 : 0,
          });
      for (const p of [...props]) if (!p.pillar && near(p, 0.5)) breakProp(p);
    }
    const list = stuck;
    stuck = [];
    for (const s of list) {
      const q = s.m.position,
        seen = new Set();
      air++;
      let t = 0;
      L.haz.push({
        end() {
          s.m.removeFromParent();
        },
        u(dt) {
          t += dt;
          const y = yawTo(q, P.pos),
            v = 10 + t * 46;
          s.m.rotation.set(0, y + Math.PI, 0);
          q.x += Math.sin(y) * v * dt;
          q.z += Math.cos(y) * v * dt;
          q.y = 1;
          for (const e of foes())
            if (!seen.has(e) && dist(e.pos, q) < e.r + 0.35) {
              seen.add(e);
              hit(e, 9, y, { color: OR, kb: 2, pierceGuard: 1 });
            }
          if (dist(q, P.pos) < 0.9 || t > 3) {
            air--;
            P.ammo++;
            if (has('retrieve') && seen.size) P.hp = Math.min(P.max, P.hp + 2);
            return true;
          }
          return false;
        },
      });
    }
    return { dur: 0.32, at: [], arm: () => [1.3, 0.3], armB: () => [-0.6, 0.5], k: 26, mv: 0.4 };
  },
  throw() {
    sfx.cut();
    return {
      dur: 0.26,
      at: [0.05],
      cancel: 0.16,
      arm: (t) => [t < 0.06 ? 1.1 : -0.7, 0],
      armB: () => [0.2, 0.5],
      k: 38,
      mv: 0.8,
      fn() {
        for (const o of [-0.15, 0, 0.15])
          shoot({
            x: P.pos.x,
            z: P.pos.z,
            yaw: P.yaw + o,
            v: 30,
            life: 0.5,
            dmg: 12,
            r: 0.35,
            color: OR,
            mesh: thrown('star', 1),
            spin: 30,
            opts: { kb: 3 },
          });
      },
    };
  },
  upgrades: [
    ['quiver', 'Deep quiver', 'common', 2, 'Carry four more arrows.'],
    ['barbed', 'Barbed thread', 'common', 1, 'Threads cut 60% deeper.'],
    ['split', 'Splitting shaft', 'rare', 1, 'Full draw looses three arrows.'],
    ['hunt', 'Hunting feather', 'rare', 1, 'Quick arrows curve toward enemies.'],
    ['snare', 'Snare', 'common', 1, 'Threads hold enemies in place for a second.'],
    ['retrieve', 'Red feather', 'common', 1, 'Arrows that cut on their way back heal you.'],
  ],
};
