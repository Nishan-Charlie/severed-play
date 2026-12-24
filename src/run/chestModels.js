// The five chests, Common to Legendary (tools/blender/build_chests.py -> assets/chests.json), each in three pieces that move.
import { THREE, inked, ink } from '../core/core.js';
import { decode } from '../animation/models/gear.js';

const D = await fetch('assets/chests.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null),
  made = {},
  piece = (id) => (made[id] ||= decode(D[id]));
export const hasChests = !!D;

/** A chest standing on the ground, front to +z: { g, lid, lock }. lid.rotation.x = 0 is shut, below 0 opens it. */
export function buildChest(tier, paint, line = ink) {
  const g = new THREE.Group(),
    lid = new THREE.Group(),
    lock = new THREE.Group(),
    k = `c${tier}_`;
  inked(piece(k + 'base'), paint, 0, 0, 0, g, line);
  inked(piece(k + 'lid'), paint, 0, 0, 0, lid, line);
  inked(piece(k + 'lock'), paint, 0, 0, 0, lock, line);
  lid.position.set(0, ...D._.hinge);
  lock.position.set(0, ...D._.lock);
  g.add(lid, lock);
  return { g, lid, lock };
}
