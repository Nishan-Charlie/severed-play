// Debris: pieces knocked off things, breakable props and what they drop.
import RAPIER from 'rapier';
import { THREE, V, rnd, pickOne, dist, inked, weld } from '../core/core.js';
import { puff, sfx } from '../effects/fx.js';
import { note } from '../progression/progress.js';
import { world, grp, G_D, G_S } from './worldPhysics.js';
import { raster } from './nav.js';
import { paint, stoneC } from './sceneryKit.js';

/* debris */
export const debris = [],
  props = [];
export function addDebris(m, half, vel, life = 6, off = V()) {
  const p = m.position;
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(p.x, Math.max(p.y, 0.1), p.z)
      .setRotation(m.quaternion)
      .setLinvel(vel.x, vel.y, vel.z)
      .setAngvel({ x: rnd(-9, 9), y: rnd(-9, 9), z: rnd(-9, 9) })
      .setAngularDamping(0.6),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(...half.toArray().map((v) => Math.max(0.03, v)))
      .setTranslation(off.x, off.y, off.z)
      .setRestitution(0.3)
      .setFriction(0.8)
      .setDensity(0.35)
      .setCollisionGroups(grp(G_D, G_S | G_D)),
    body,
  );
  debris.push({ m, body, t: life + rnd(2), s: m.scale.clone() });
  if (debris.length > 110) dropDebris(0);
}
export function dropDebris(i) {
  const d = debris[i];
  world.removeRigidBody(d.body);
  d.m.removeFromParent();
  debris.splice(i, 1);
}
const chunk = {};
function chunkG(c) {
  return (
    chunk[c] ||
    (chunk[c] = [0, 1, 2].map(() =>
      weld([
        [
          new THREE.DodecahedronGeometry(0.5),
          c,
          [0, 0, 0],
          [rnd(3), rnd(3), 0],
          [rnd(0.7, 1.2), rnd(0.6, 1), rnd(0.7, 1.2)],
        ],
      ]),
    ))
  );
}
export function shatter(x, y, z, color, n, size, dir, spd = 5, h = 1) {
  for (let i = 0; i < n; i++) {
    const s = rnd(0.45, 1) * size,
      m = inked(
        pickOne(chunkG(color)),
        paint,
        x + rnd(-size, size) * 0.8,
        y + rnd(h),
        z + rnd(-size, size) * 0.8,
      );
    m.scale.setScalar(s);
    addDebris(
      m,
      V(s * 0.4, s * 0.35, s * 0.4),
      V((dir ? dir.x * spd : 0) + rnd(-3, 3), rnd(1, 5), (dir ? dir.z * spd : 0) + rnd(-3, 3)),
    );
  }
}
export function blast(x, z, r, power) {
  for (const d of debris) {
    const t = d.body.translation(),
      l = Math.hypot(t.x - x, t.z - z);
    if (l < r) {
      const k = power * (1 - l / r) * d.body.mass(),
        n = 1 / (l + 0.3);
      d.body.applyImpulse({ x: (t.x - x) * n * k, y: k * 0.8, z: (t.z - z) * n * k }, true);
    }
  }
  for (const p of [...props]) if (!p.pillar && dist(p, { x, z }) < r) breakProp(p);
}
export const drops = { soul: null };
export function breakProp(p, dir) {
  if (p.loot) return p.strike(); // timed chests take several blows, see loot.js
  const i = props.indexOf(p);
  if (i < 0) return;
  props.splice(i, 1);
  world.removeRigidBody(p.body);
  p.m.removeFromParent();
  if (p.pillar) {
    raster();
    shatter(p.x, 0.3, p.z, stoneC[1], 18, 0.95, dir, 6, 3);
    puff(40, p.x, 1.4, p.z, 0xcfc2a4, {
      spd: 5,
      up: 3,
      size: 1.5,
      life: 1,
      power: 0.3,
      spread: 0.9,
    });
    sfx.slam();
  } else {
    shatter(p.x, 0.2, p.z, p.c, 7, 0.34, dir, 4, 0.6);
    sfx.break();
    note((s) => s.broken++);
    if (Math.random() < 0.22) drops.soul?.(p.x, p.z, 8);
  }
}
