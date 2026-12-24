// Slippery ground: the frozen stream of an arena (its ice(x, z)) and patches laid during a fight, which melt after a while.
// On ice the hero, and whoever fights him, keeps the speed he had: see stepPlayer and enemies/bosses/draugr.js.
import { THREE, scene } from '../core/core.js';

export const ICE = [],
  free = [];
let G = null,
  paint = null;
/** the ground's own material, handed over when an arena is made (importing it here would tie the modules in a knot) */
export const iceOn = (m) => (paint = m);
// a flat irregular plate: pale at the rim, deep in the middle, two cracks of white across it
function plate() {
  const p = [0, 0, 0],
    c = [],
    ix = [],
    n = 22,
    mid = new THREE.Color('#8fc7dc'),
    rim = new THREE.Color('#e6f6fb'),
    push = (k) => c.push(k.r, k.g, k.b);
  push(mid);
  for (const [k, col] of [
    [0.72, mid],
    [1, rim],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        r = k * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7));
      p.push(Math.sin(a) * r, k === 1 ? -0.004 : 0, Math.cos(a) * r);
      push(col);
    }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    ix.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + n + j, 1 + i, 1 + n + j, 1 + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      p.map((_, i) => +(i % 3 === 1)),
      3,
    ),
  );
  g.setIndex(ix);
  return g;
}
export function layIce(x, z, r, dur) {
  let m = free.pop();
  if (!m) {
    m = new THREE.Mesh((G ||= plate()), paint);
    m.receiveShadow = true;
  }
  m.position.set(x, 0.012 + (ICE.length % 9) * 0.002, z);
  m.rotation.y = x * 3 + z;
  m.scale.set(0.01, 1, 0.01);
  scene.add(m);
  ICE.push({ x, z, r, t: 0, dur, m });
}
export function stepIce(dt) {
  for (let i = ICE.length - 1; i >= 0; i--) {
    const q = ICE[i];
    q.t += dt;
    const k = Math.min(1, q.t / 0.18, (q.dur - q.t) / 0.7) * q.r;
    q.m.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
    if (q.t >= q.dur) {
      q.m.removeFromParent();
      free.push(q.m);
      ICE.splice(i, 1);
    }
  }
}
export function clearIce() {
  for (const q of ICE) {
    q.m.removeFromParent();
    free.push(q.m);
  }
  ICE.length = 0;
}
export const icePatch = (x, z) => ICE.some((q) => Math.hypot(q.x - x, q.z - z) < q.r * 0.92);
