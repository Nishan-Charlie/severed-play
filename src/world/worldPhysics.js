// The Rapier physics world, its collision groups and floor, and helpers for solids and capsules.
import RAPIER from 'rapier';
import { V } from '../core/core.js';

await RAPIER.init();
export const world = new RAPIER.World({ x: 0, y: -22, z: 0 }),
  G_S = 1,
  G_P = 2,
  G_E = 4,
  G_D = 8,
  grp = (m, f) => ((m << 16) | f) >>> 0;
export const PLAZA = 14.5,
  SIZE = 32;
const SG = grp(G_S, 15),
  fix = (d, x, y, z) => {
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
    world.createCollider(d.setCollisionGroups(SG), b);
    return b;
  };
const floorB = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
world.createCollider(
  RAPIER.ColliderDesc.cylinder(0.5, 90).setFriction(0.9).setCollisionGroups(SG),
  floorB,
);
// the wall around the playable floor: one cuboid per edge of the current shape (a safety net behind the scenery), on one fixed body
const ringB = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
export const extras = [],
  marks = [],
  resetHooks = [];
export function solidDisc(x, z, r, h = 2.5, nav = true, phys = true) {
  const b = phys ? fix(RAPIER.ColliderDesc.cylinder(h / 2, r).setFriction(0.2), x, h / 2, z) : null,
    e = { x, z, r, b, nav };
  extras.push(e);
  return e;
} // call raster() once after adding or dropping a batch
export function solidBox(x, z, hw, hd, yaw, h = 4) {
  return fix(
    RAPIER.ColliderDesc.cuboid(hw, h / 2, hd).setRotation({
      x: 0,
      y: Math.sin(yaw / 2),
      z: 0,
      w: Math.cos(yaw / 2),
    }),
    x,
    h / 2,
    z,
  );
}
export function dropSolid(e) {
  const i = extras.indexOf(e);
  if (i >= 0) extras.splice(i, 1);
  if (e.b) world.removeRigidBody(e.b);
  else if (e && e.handle !== undefined && e.r === undefined) world.removeRigidBody(e);
}
export const home = V(); // centre of the current plaza
export function capsule(x, z, r, h, g, f) {
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, h + r + 0.02, z)
      .lockRotations()
      .setCcdEnabled(true),
  );
  const col = world.createCollider(
    // the hero's friction is 0 against everything (Min, not Rapier's default Average): averaged with a ledge's 0.6 he used
    // to stick to the face of a block he jumped at while pressing into it, hanging half a metre up
    RAPIER.ColliderDesc.capsule(h, r)
      .setFriction(0)
      .setFrictionCombineRule(
        g === G_P ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average,
      )
      .setDensity(g === G_P ? 1.2 : 2)
      .setCollisionGroups(grp(g, f)),
    body,
  );
  return { body, col };
}

export { SG, ringB, fix, floorB };
