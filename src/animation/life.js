/* Secondary motion, the part of animation nobody poses by hand:
   - cloth: scarves on the heroes and rags on the hollow folk, a chain of points that hangs from the body and trails
     behind it, pushed by wind and gusts (verlet: each point remembers where it was, gravity and wind pull, links keep length)
   - trails: a fading streak behind any weapon tip that moves fast enough, so every swing reads as one fluid arc
   Both are made the first time a figure is posed (see pose in models.js) and cleared once it stops being posed. */
import { THREE, scene, V, toon, calm } from '../core/core.js';
import { air } from '../world/air.js';
const live = new Set(),
  tv = V(),
  tw = V(),
  R = V(),
  GRAV = -7.5;
let clock = 0;
// who wears what: [anchor, offset from it, links, length, width, colour]
const HERO_SCARF = {
  ren: '#b5352b',
  isolde: '#e8dcc0',
  vesper: '#6a3a8a',
  kael: '#3f6a3a',
  juno: '#d8a640',
  mortimer: '#3a2f44',
  barnaby: '#e0c040',
  bit: '#4fe0d2',
};
const RAGGED = new Set([
  'grunt',
  'spear',
  'caster',
  'shield',
  'stalker',
  'hexer',
  'duelist',
  'archer',
  'bomber',
  'brute',
  'warden',
]);
function cloth(f) {
  const c = [];
  if (f.cape || f.quad || f.wing) return c;
  const s = HERO_SCARF[f.n];
  if (s) {
    const [ny, nz] = f.neck || [0.58, -0.17]; // the back of the neck, in the pelvis's space
    c.push(
      ['torso', [0.07, ny, nz], 7, 0.95, 0.13, s, 1.15],
      ['torso', [-0.06, ny - 0.02, nz + 0.01], 6, 0.7, 0.11, s, 1],
    );
    // Ren's obi: two short sash tails at the knot on his hip, light enough to flutter
    if (f.n === 'ren' && f.torso)
      c.push(
        ['hips', [0.12, 0.1, 0.115], 5, 0.42, 0.07, s, 1.4],
        ['hips', [0.07, 0.1, 0.13], 4, 0.32, 0.056, s, 1.3],
      );
  } else if (RAGGED.has(f.n)) {
    c.push(['torso', [0, 0.08, -0.24], 6, 0.75, 0.26, '#2a2228', 0.9]);
    if (f.n !== 'brute' && f.n !== 'warden')
      c.push(['torso', [0.14, 0.04, -0.2], 5, 0.55, 0.12, '#3b2a2a', 0.8]);
  }
  return c.map(([at, off, n, len, w, col, fl]) =>
    at === 'hips'
      ? strip(f.torso, off, n, len * f.s, w, col, fl, true)
      : at === 'torso' && f.chest
        ? strip(f.chest, [off[0], off[1] - (f.sp0 ?? 0.15), off[2]], n, len * f.s, w, col, fl, !!s)
        : strip(f[at], off, n, len * f.s, w, col, fl, !!s),
  );
} // a jointed spine: hang it from the chest (15 cm above the pelvis pivot)
function strip(at, off, n, len, w, col, fl, shadow) {
  const pts = [],
    old = [],
    a = at.localToWorld(tv.set(...off)),
    L = len / (n - 1);
  for (let i = 0; i < n; i++) {
    pts.push(a.clone().setY(a.y - i * L));
    old.push(pts[i].clone());
  }
  const g = new THREE.BufferGeometry(),
    P = new Float32Array(n * 6),
    idx = [];
  for (let i = 0; i < n - 1; i++) {
    const k = i * 2;
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, clothMat(col));
  m.castShadow = shadow; // only heroes' scarves cast shadows: a crowd of rags would double their draw calls
  m.frustumCulled = false;
  scene.add(m);
  return { at, off, n, L, w, fl, pts, old, m, P, hp: null, ap: a.clone() };
}
function stepStrip(s, f, dt) {
  const { pts, old, n, L } = s;
  const a = s.at.localToWorld(tv.set(...s.off));
  // the swing of the weapon hand, less the body's own travel, flicks the cloth after it: every cut makes the scarf snap
  let hx = 0,
    hy = 0,
    hz = 0;
  if (f.hand && dt > 0) {
    const h = f.hand.getWorldPosition(R);
    if (s.hp && h.distanceToSquared(s.hp) < 1) {
      // (a jump of a metre or more is a teleport or respawn, not a swing)
      hx = (h.x - s.hp.x - (a.x - s.ap.x)) * 0.1;
      hy = (h.y - s.hp.y - (a.y - s.ap.y)) * 0.05;
      hz = (h.z - s.hp.z - (a.z - s.ap.z)) * 0.1;
    } else if (!s.hp) s.hp = h.clone();
    s.hp.copy(h);
  }
  s.ap.copy(a);
  pts[0].copy(a);
  old[0].copy(a);
  const k = dt * dt,
    wx = air.x * (1.1 + air.g * 4.2) * s.fl,
    wz = air.z * (1.1 + air.g * 4.2) * s.fl,
    fl = calm ? 0 : Math.sin(clock * 9 + s.off[0] * 40) * 0.9;
  for (let i = 1; i < n; i++) {
    const p = pts[i],
      o = old[i],
      vx = (p.x - o.x) * 0.93,
      vy = (p.y - o.y) * 0.93,
      vz = (p.z - o.z) * 0.93;
    o.copy(p);
    const t = i / (n - 1);
    p.x += vx + (wx + fl * air.z * 0.4) * k * 12 + hx * t;
    p.y += vy + GRAV * k * 12 + hy * t;
    p.z += vz + (wz - fl * air.x * 0.4) * k * 12 + hz * t;
    if (p.y < 0.04) p.y = 0.04;
  }
  for (let it = 0; it < 3; it++)
    for (let i = 1; i < n; i++) {
      const p = pts[i],
        q = pts[i - 1],
        dx = p.x - q.x,
        dy = p.y - q.y,
        dz = p.z - q.z,
        d = Math.hypot(dx, dy, dz) || 1e-4,
        e = (d - L) / d;
      if (i === 1) {
        p.x -= dx * e;
        p.y -= dy * e;
        p.z -= dz * e;
      } else {
        p.x -= dx * e * 0.5;
        p.y -= dy * e * 0.5;
        p.z -= dz * e * 0.5;
        q.x += dx * e * 0.5;
        q.y += dy * e * 0.5;
        q.z += dz * e * 0.5;
      }
    }
  // the strip lies flat across the body's right-hand direction, narrowing toward its end
  const y = f.g.rotation.y + (f.b?.rotation.y || 0);
  R.set(Math.cos(y), 0, -Math.sin(y));
  const P = s.P;
  for (let i = 0; i < n; i++) {
    const h = s.w * 0.5 * (1 - (0.45 * i) / (n - 1)) * f.s,
      p = pts[i];
    P[i * 6] = p.x - R.x * h;
    P[i * 6 + 1] = p.y;
    P[i * 6 + 2] = p.z - R.z * h;
    P[i * 6 + 3] = p.x + R.x * h;
    P[i * 6 + 4] = p.y;
    P[i * 6 + 5] = p.z + R.z * h;
  }
  s.m.geometry.attributes.position.needsUpdate = true;
  s.m.geometry.computeVertexNormals();
}
/* weapon trail: the last dozen positions of the blade, drawn as a ribbon that fades from bright to nothing */
const TN = 12;
// one material for every trail (colour comes from the vertices), never disposed, so its shader is compiled once.
// A dot of it is always in the scene, which gets it compiled during the start-up warm-up instead of in the first fight.
const trailM = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
});
{
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, -50, 0, 0, -50, 0, 0, -50, 0], 3),
  );
  g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
  const m = new THREE.Mesh(g, trailM);
  m.frustumCulled = false;
  scene.add(m);
}
const clothM = {},
  clothMat = (c) => clothM[c] || (clothM[c] = toon(c, { side: THREE.DoubleSide }));
{
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, -50, 0, 0, -50, 0, 0, -50, 0], 3),
  );
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const m = new THREE.Mesh(g, clothMat('#2a2228'));
  m.frustumCulled = false;
  scene.add(m);
} // same warm-up for cloth
function trail() {
  const g = new THREE.BufferGeometry(),
    P = new Float32Array(TN * 6),
    C = new Float32Array(TN * 6),
    idx = [];
  for (let i = 0; i < TN - 1; i++) {
    const k = i * 2;
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, trailM);
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  return { m, P, C, s: [], last: V(), c: new THREE.Color() };
}
// the weapon's tip, in the hand's own space: the far end of whatever the hand holds, along its longest side
const BB = new THREE.Box3(),
  BX = new THREE.Box3();
function reach(f) {
  f.reachN = f.hand.children.length;
  BB.makeEmpty();
  for (const o of f.hand.children)
    if (o.geometry && o.visible) {
      o.geometry.computeBoundingBox();
      BX.copy(o.geometry.boundingBox).applyMatrix4(o.matrix);
      BB.union(BX);
    }
  if (BB.isEmpty()) return null;
  const lo = BB.min,
    hi = BB.max,
    ax = ['x', 'y', 'z'].sort(
      (a, b) =>
        Math.max(Math.abs(lo[b]), Math.abs(hi[b])) - Math.max(Math.abs(lo[a]), Math.abs(hi[a])),
    )[0],
    t = V();
  t[ax] = Math.abs(hi[ax]) > Math.abs(lo[ax]) ? hi[ax] : lo[ax];
  return Math.abs(t[ax]) > 0.35 ? t : null;
}
function stepTrail(t, f, dt) {
  if (f.reachN !== f.hand.children.length || (f.blade && f.bladeV !== f.blade.visible)) {
    f.bladeV = f.blade?.visible;
    f.reach = reach(f);
  }
  const r = f.reach;
  if (!r) {
    t.m.visible = false;
    return;
  }
  const tip = f.hand.localToWorld(tv.copy(r)),
    base = f.hand.localToWorld(tw.copy(r).multiplyScalar(f.trailC === undefined ? 0.4 : 0.8)), // the hero's is a thin edge: his slashes have shapes of their own (slashLooks.js)
    v = tip.distanceTo(t.last) / Math.max(dt, 1e-3);
  t.last.copy(tip);
  for (const q of t.s) q.a -= dt * 6;
  while (t.s.length && t.s.at(-1).a <= 0) t.s.pop();
  if (v > 8 && v < 120)
    t.s.unshift({ b: base.clone(), t: tip.clone(), a: Math.min(1, (v - 8) / 14) });
  if (t.s.length > TN) t.s.length = TN;
  t.m.visible = t.s.length > 1;
  if (!t.m.visible) return;
  t.c.set(f.trailC ?? 0xcfe8ff);
  const { P, C } = t;
  for (let i = 0; i < TN; i++) {
    const q = t.s[Math.min(i, t.s.length - 1)],
      k =
        i < t.s.length
          ? Math.max(0, q.a) * (1 - i / TN) * (f.trailC === undefined ? 0.9 : 0.55)
          : 0;
    P[i * 6] = q.b.x;
    P[i * 6 + 1] = q.b.y;
    P[i * 6 + 2] = q.b.z;
    P[i * 6 + 3] = q.t.x;
    P[i * 6 + 4] = q.t.y;
    P[i * 6 + 5] = q.t.z;
    C[i * 6] = t.c.r * k * 0.35;
    C[i * 6 + 1] = t.c.g * k * 0.35;
    C[i * 6 + 2] = t.c.b * k * 0.35;
    C[i * 6 + 3] = t.c.r * k;
    C[i * 6 + 4] = t.c.g * k;
    C[i * 6 + 5] = t.c.b * k;
  }
  t.m.geometry.attributes.position.needsUpdate = t.m.geometry.attributes.color.needsUpdate = true;
}
// called at the end of pose()
export function animate(f, dt) {
  f.posed = clock;
  if (!f.life) {
    f.life = { cloth: cloth(f), trail: f.hand ? trail() : null };
    live.add(f);
  }
  if (!f.g.visible || !f.g.parent) return;
  f.g.updateMatrixWorld(true);
  for (const s of f.life.cloth) {
    s.m.visible = !f.sk; // a Blender-made hero has its own scarf and sash bones
    if (!f.sk) stepStrip(s, f, dt);
  }
  if (f.life.trail) stepTrail(f.life.trail, f, dt);
}
// called once a frame: anything not posed lately (dead, removed, or hidden in a menu) loses its cloth and trail
export function sweepLife(dt) {
  clock += dt;
  for (const f of live)
    if (clock - f.posed > 0.4) {
      for (const s of f.life.cloth) {
        s.m.removeFromParent();
        s.m.geometry.dispose();
      }
      if (f.life.trail) {
        f.life.trail.m.removeFromParent();
        f.life.trail.m.geometry.dispose();
      }
      f.life = null;
      live.delete(f);
    }
}
