// Shared by the mythic bosses: the third warning colour (blue: jump), and hazards that respect the hero's jump.
import { P, L, shake } from '../../core/state.js';
import { dist, rnd, yawTo, angd } from '../../core/core.js';
import { puff, sparks, telegraph, kill, sfx } from '../../effects/fx.js';
import { bounds, arenaNow, dropLoose } from '../../world/stage.js';
import { mow } from '../../world/world.js';
import { hurt } from '../../player/player.js';
import { stepPuppet } from '../../animation/puppet.js';
import { windT } from '../foeBrain.js';

export const MUD = 0x5e4429;
/** off the ground high enough to clear a wave */
export const jumping = () => P.air && P.body.translation().y - 0.95 > 0.22;
/** a warning on the ground: colour 0 red (roll), 1 gold (parry), 2 blue (jump) */
export function warn(shape, x, z, yaw, colour) {
  const t = telegraph(shape, x, z, yaw);
  t.material.uniforms.g.value = colour;
  return t;
}
/** the enemy's frame, handed to its puppet */
export function drive(e, dt, vx, vz) {
  const f = e.f;
  f.vx = vx;
  f.vz = vz;
  stepPuppet(f, dt, {
    st: e.st,
    an: e.an,
    q: e.wq ?? 0,
    wt: e.wt || (e.atk ? windT(e.atk) : 1),
    t: e.t,
    e,
  });
}
/** what stands in the arena near a point: something heavy to run into */
export function heavyAt(x, z, r) {
  const A = arenaNow();
  return A?.up?.find((s) => dist(s, { x, z }) < s.r + r) || null;
}
/** he hit it. Soft things go to pieces; hard ones only shudder */
export function crash(s) {
  const A = arenaNow();
  sfx.slam();
  shake(0.7);
  puff(30, s.x, 1, s.z, 0xcdb58a, { spd: 5, up: 3, size: 1.2, life: 0.8, power: 0.4 });
  sparks(14, s.x, 0.8, s.z, 0xd9b27a, { spd: 9 });
  if (s.hard) {
    const m = A.loose[s.id];
    let t = 0;
    if (m)
      L.haz.push({
        end: () => m.rotation.set(0, 0, 0),
        u(dt) {
          t += dt;
          const k = Math.exp(-4 * t) * 0.06;
          m.rotation.set(Math.sin(t * 34) * k, 0, Math.cos(t * 31) * k);
          return t > 1.2;
        },
      });
    if (s.id === 'tree')
      puff(26, s.x + 1.2, 3.6, s.z, 0xb5642c, {
        spd: 2,
        up: 0,
        size: 0.22,
        life: 2.6,
        grav: 2,
        spread: 1.4,
        power: 1,
      });
  } else dropLoose(s);
}
/** a line of ground that bursts outward from (x, z) along yaw at speed v. Jump it, or stand beside it */
export function furrow(e, x, z, yaw, len, dmg, o = {}) {
  const v = o.v || 15,
    w = o.w || 0.55;
  let d = 0.6,
    hit = false,
    next = 0;
  L.haz.push({
    end() {},
    u(dt) {
      d += v * dt;
      const sx = Math.sin(yaw),
        sz = Math.cos(yaw);
      while (next < d) {
        const X = x + sx * next,
          Z = z + sz * next;
        next += 0.7;
        if (bounds() && bounds().depth(X, Z) < 0) return true;
        puff(8, X, 0.15, Z, o.col || MUD, {
          spd: 1.2,
          up: 6.5,
          size: 0.8,
          life: 0.5,
          grav: 12,
          power: 0.6,
        });
        if (Math.random() < 0.4) sparks(2, X, 0.2, Z, o.spark || 0x9a7a52, { spd: 4, up: 4 });
        mow(X, Z, 0.6);
      }
      if (!hit && P.st !== 'dead') {
        const px = P.pos.x - x,
          pz = P.pos.z - z,
          along = px * sx + pz * sz,
          off = Math.abs(px * sz - pz * sx);
        if (off < w + 0.18 && Math.abs(along - d + 0.4) < 0.9) {
          if (!jumping()) {
            hit = true;
            hurt(dmg, e, 0, 8);
          }
        }
      }
      return d > len;
    },
  });
}
/** a patch of wet ground that slows the hero for a while */
export function mire(x, z, r, dur) {
  let t = 0;
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      if (Math.random() < dt * 16) {
        const a = rnd(Math.PI * 2),
          d = Math.sqrt(Math.random()) * r;
        puff(1, x + Math.sin(a) * d, 0.1, z + Math.cos(a) * d, MUD, {
          spd: 0.4,
          up: 1,
          size: 0.7,
          life: 0.8,
          power: 0.5,
        });
      }
      if (P.st !== 'dead' && dist({ x, z }, P.pos) < r)
        P.ail.slow = Math.max(P.ail.slow || 0, 0.25);
      return t > dur;
    },
  });
}
export { kill, angd, yawTo };
