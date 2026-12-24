/* Ragdolls: on death (and on a killing launch or Sever) a figure's joint chain is handed to Rapier.
   Each bone pivot becomes a capsule body at exactly where the pose left it, joined to its parent at the pivot:
   ball joints for spine, neck, shoulders and hips, hinges with limits for elbows and knees. The bodies inherit the
   figure's ground velocity plus the blow, tumble, settle, then sink and shrink away after about 2.5 s.
   Bodies are pooled in CAP slots (11 bodies each, made once and reused); past the cap the caller falls back to the old shatter death.

   ragdoll(f,{dir,power,vel,life,hold}) → true (vel defaults to the rig's measured ground velocity) if the figure was taken (f.rag is set; pose() leaves it alone)
   stepRagdolls(dt)                      once a frame, after the physics step
   unrag(f)                              put the bones back on the figure (used for the player, whose figure is reused) */
import RAPIER from 'rapier';
import { THREE, scene } from '../core/core.js';
import { world, G_S, G_D, grp } from '../world/world.js';
import { animate } from './life.js';
export const CAP = 6;
const slots = [],
  live = [],
  KEYS = ['torso', 'chest', 'head', 'A', 'B', 'AA', 'BB', 'L', 'R', 'LL', 'RR'],
  GROUP = grp(G_D, G_S),
  UPX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2),
  Q0 = new THREE.Quaternion();
const _v = new THREE.Vector3(),
  _q = new THREE.Quaternion();
function slot() {
  let s = slots.find((s) => !s.f);
  if (s) return s;
  if (slots.length >= CAP) return null;
  s = { f: null, b: {}, c: {}, j: [] };
  for (const k of KEYS) {
    const b = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setEnabled(false)
        .setLinearDamping(0.15)
        .setAngularDamping(k === 'torso' || k === 'chest' ? 1.2 : 2.2)
        .setCcdEnabled(k === 'head' || k === 'torso'),
    );
    s.b[k] = b;
    s.c[k] = world.createCollider(
      RAPIER.ColliderDesc.capsule(0.1, 0.1)
        .setFriction(0.9)
        .setRestitution(0.08)
        .setCollisionGroups(GROUP),
      b,
    );
  }
  slots.push(s);
  return s;
}
// shape of each bone in its pivot's own space (unscaled): radius, half height, centre, axis the capsule runs along
function shape(f, k) {
  const w = f.bw || 1,
    own = f.ragS?.[{ B: 'A', BB: 'AA', R: 'L', RR: 'LL' }[k] || k];
  if (own) return own; // a hero with its own skeleton sizes its own capsules
  switch (k) {
    case 'torso':
      return f.chest ? [0.2 * w, 0.07, 0, -0.05, 0, 'y', 2] : [0.22 * w, 0.18, 0, 0.16, 0, 'y', 2];
    case 'chest':
      return [0.22 * w, 0.09, 0, 0.2, 0, 'y', 1.6];
    case 'head':
      return [0.26, 0.03, 0, 0.27, 0, 'y', 0.8];
    case 'A':
    case 'B':
      return f.AA ? [0.09, 0.04, 0, 0, 0.09, 'z', 1] : [0.09, 0.16, 0, 0, 0.24, 'z', 1];
    case 'AA':
    case 'BB':
      return [0.085, 0.1, 0, 0, 0.17, 'z', 1];
    case 'L':
    case 'R':
      return f.LL ? [0.1, 0.05, 0, -0.1, 0, 'y', 1] : [0.1, 0.2, 0, -0.3, 0, 'y', 1];
    case 'LL':
    case 'RR':
      return [0.1, 0.15, 0, -0.25, 0, 'y', 1];
  }
}
const parentOf = (f, k) =>
  ({
    chest: 'torso',
    head: f.chest ? 'chest' : 'torso',
    A: f.chest ? 'chest' : 'torso',
    B: f.chest ? 'chest' : 'torso',
    AA: 'A',
    BB: 'B',
    L: 'torso',
    R: 'torso',
    LL: 'L',
    RR: 'R',
  })[k];
export function ragdoll(f, { dir = 0, power = 1, vel = null, life = 2.6, hold = false } = {}) {
  if (
    !f ||
    f.rag ||
    f.quad ||
    f.wing ||
    f.float ||
    !f.torso ||
    !f.L ||
    !f.A ||
    !f.head ||
    !f.g.parent
  )
    return false;
  const s = slot();
  if (!s) return false;
  const keys = KEYS.filter((k) => f[k]),
    S = f.s,
    saved = [];
  f.g.updateMatrixWorld(true);
  for (const k of keys) {
    const o = f[k];
    saved.push([o, o.parent, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
  }
  for (const k of keys) {
    const o = f[k];
    scene.attach(o);
    o.scale.setScalar(S);
  }
  const v = vel || f.rig?.gait.vs.x || { x: 0, z: 0 },
    dx = Math.sin(dir),
    dz = Math.cos(dir),
    p = power;
  for (const k of KEYS) {
    const b = s.b[k];
    if (!f[k]) {
      b.setEnabled(false);
      continue;
    }
    const o = f[k],
      [r, h, cx, cy, cz, ax, dens] = shape(f, k),
      c = s.c[k];
    c.setRadius(r * S);
    c.setHalfHeight(h * S);
    c.setTranslationWrtParent({ x: cx * S, y: cy * S, z: cz * S });
    c.setRotationWrtParent(ax === 'z' ? UPX : Q0);
    c.setDensity(dens);
    b.setTranslation(o.position, false);
    b.setRotation(o.quaternion, false);
    const up =
      k === 'head'
        ? 1.35
        : k === 'chest'
          ? 1.15
          : k === 'torso'
            ? 0.9
            : k[0] === 'L' || k[0] === 'R'
              ? 0.45
              : 0.8; // the blow lands on the upper body; the legs trail, so it topples
    const hz = Math.min(7, 2.1 * p) * up;
    b.setLinvel({ x: v.x + dx * hz, y: (1.2 + 0.7 * p) * up, z: v.z + dz * hz }, false);
    b.setAngvel(
      {
        x: dz * p * 1.6 + (Math.random() - 0.5) * 1.5,
        y: (Math.random() - 0.5) * 2,
        z: -dx * p * 1.6 + (Math.random() - 0.5) * 1.5,
      },
      false,
    );
    b.setEnabled(true);
    b.wakeUp();
  }
  for (const k of keys) {
    const pk = parentOf(f, k);
    if (!pk || !f[pk]) continue;
    const P = f[pk],
      C = f[k];
    _q.copy(P.quaternion).invert();
    _v.copy(C.position).sub(P.position).applyQuaternion(_q);
    const a1 = { x: _v.x, y: _v.y, z: _v.z },
      a2 = { x: 0, y: 0, z: 0 },
      hinge = k === 'AA' || k === 'BB' || k === 'LL' || k === 'RR';
    const j = world.createImpulseJoint(
      hinge
        ? RAPIER.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 })
        : RAPIER.JointData.spherical(a1, a2),
      s.b[pk],
      s.b[k],
      true,
    );
    if (hinge) j.setLimits(...(k === 'LL' || k === 'RR' ? [-0.05, 2.5] : [-2.6, 0.05]));
    s.j.push(j);
  }
  s.f = f;
  s.keys = keys;
  s.saved = saved;
  s.t = 0;
  s.life = life;
  s.hold = hold;
  s.S = S;
  live.push(s);
  f.cape && (f.cape.visible = !f.sk); // a Blender hero wears its own
  f.rag = {
    slot: s,
    posed() {
      if (s.hold && s.t > s.life) unrag(f);
    },
  };
  return true;
}
function freeSlot(s) {
  for (const j of s.j) world.removeImpulseJoint(j, true);
  s.j.length = 0;
  for (const k of KEYS) s.b[k].setEnabled(false);
  const i = live.indexOf(s);
  if (i >= 0) live.splice(i, 1);
  s.f = null;
}
export function unrag(f) {
  const s = f?.rag?.slot;
  if (!s) return;
  for (const [o, p, pos, q, sc] of s.saved) {
    p.add(o);
    o.position.copy(pos);
    o.quaternion.copy(q);
    o.scale.copy(sc);
  }
  freeSlot(s);
  f.rag = null;
  f.pp = null;
  if (f.rig) f.rig.gait.ready = false;
}
export function stepRagdolls(dt) {
  for (let i = live.length - 1; i >= 0; i--) {
    const s = live[i],
      f = s.f;
    s.t += dt;
    const sink = s.hold ? 0 : Math.max(0, s.t - s.life);
    if (sink > 0 && s.b.torso.isEnabled()) for (const k of s.keys) s.b[k].setEnabled(false); // settled: freeze and sink into the ground
    for (const k of s.keys) {
      const o = f[k];
      if (!sink) {
        const b = s.b[k];
        o.position.copy(b.translation());
        o.quaternion.copy(b.rotation());
      } else {
        o.position.y -= dt * 0.55 * s.S;
        if (sink > 0.5) o.scale.setScalar(s.S * Math.max(0.01, 1 - (sink - 0.5) / 0.5));
      }
      o.updateMatrixWorld(true);
    }
    if (!sink) animate(f, dt); // scarves and rags keep moving with the body
    if (sink > 1) {
      for (const k of s.keys) f[k].removeFromParent();
      f.g.removeFromParent();
      f.m.dispose();
      f.wm.dispose();
      f.cape?.material.dispose();
      freeSlot(s);
      f.rag = null;
    }
  }
}
