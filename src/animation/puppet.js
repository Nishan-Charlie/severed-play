// Puppets: creatures and bosses modelled in Blender as a tree of bones (tools/blender/creature_kit.py), animated here.
// Each has its own rig file (animation/clips/*.js): how it walks, how it stands, and a clip for every attack.
//   A pose is { bone: [x, y, z] in degrees, 'bone@': [x, y, z] in metres, 'bone*': size }. root is the whole body.
//   A clip is { w: [[0..1, pose], ...] over the warning, h: [[seconds, pose], ...] from the strike on, ev/hv: [[when, name]] }.
//   Feet are solved: 'footL@' moves where a foot stands, so a body can sink or lean and the feet stay where they are.
//   Hands hold: a grip ties a hand to a point on a weapon, so clips move the weapon and the arms follow it.
//   Soft bones (bellies, ears, tails, cloth) trail behind on loose springs.
import { THREE, toon, ink, mesh, scene, rim, rnd, TAU, V } from '../core/core.js';
import { skin } from '../surface/skin.js';
import { bakedPart } from './models/kit.js';

const D2R = Math.PI / 180,
  load = (u) =>
    fetch(u)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({})),
  DATA = Object.assign(
    {},
    ...(await Promise.all(['assets/mythics.json', 'assets/creatures.json'].map(load))),
  ),
  geo = {};
export const hasPuppet = (id) => !!DATA[id];
const geoOf = (id) =>
  geo[id] ||
  (geo[id] = Object.fromEntries(Object.entries(DATA[id].parts).map(([b, d]) => [b, bakedPart(d)])));

const Q = () => new THREE.Quaternion(),
  M = () => new THREE.Matrix4(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  X = V(),
  Y = V(),
  Z = V(),
  bx = V(),
  by = V(),
  bz = V(),
  t1 = V(),
  t2 = V(),
  t3 = V(),
  t4 = V(),
  m1 = M(),
  m2 = M(),
  m3 = M(),
  q1 = Q(),
  q2 = Q(),
  q3 = Q(),
  one = V(1, 1, 1);

export function puppet(id, rig, scale = 1) {
  const G = geoOf(id),
    S = (rig.s || 1) * scale,
    g = new THREE.Group(),
    b = new THREE.Group(),
    m = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    parts = [],
    B = {};
  g.add(b);
  g.scale.setScalar(S);
  const at = {};
  for (const [n, p, x, y, z] of DATA[id].sk) {
    const o = new THREE.Group(),
      a = at[p] || [0, 0, 0];
    at[n] = [x, y, z];
    o.rotation.order = 'YXZ';
    o.position.set(x - a[0], y - a[1], z - a[2]);
    (p ? B[p].o : b).add(o);
    B[n] = { o, p0: o.position.clone(), rest: at[n], r: [0, 0, 0], v: [0, 0, 0], w: 30, z: 0.8 };
    if (G[n]) {
      const q = mesh(G[n], m, 0, 0, 0, o);
      q.add(new THREE.Mesh(G[n], ink));
      parts.push(q);
      B[n].m = q;
    }
  }
  b.rotation.order = 'YXZ';
  for (const [k, l] of Object.entries(rig.lag || {}))
    if (B[k]) Object.assign(B[k], { lag: l, w: l[0], z: l[1] });
  for (const l of rig.legs || []) B[l.foot].planted = 1; // its '@' says where it stands, not where it hangs
  scene.add(g);
  const none = { visible: false },
    f = {
      n: id,
      puppet: 1,
      rig0: rig,
      g,
      b,
      B,
      m,
      wm: m,
      parts,
      s: S,
      ty: 1,
      fm: none,
      torso: (B.chest || B.body || Object.values(B)[0]).o,
      head: (B.head || Object.values(B)[0]).o,
      root: { r: [0, 0, 0], v: [0, 0, 0], p: [0, 0, 0], pv: [0, 0, 0], k: 1, kv: 0 },
      gait: rnd(1),
      mv: 0,
      t: rnd(9),
      fl: 0,
      pf: 0,
      vx: 0,
      vz: 0,
      lv: { x: 0, z: 0 },
      st: '',
      on: rig.on,
    };
  f.fall = (dir) => fall(f, dir);
  return f;
}

/* ── sampling ── */
const ease = {
  io: (u) => u * u * (3 - 2 * u),
  in: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 3,
  lin: (u) => u,
  back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
};
const zero = {};
function addPose(acc, p, w) {
  for (const k in p) {
    const v = p[k],
      a = acc[k];
    if (typeof v === 'number') {
      // sizes and weights rest at 1 (bone*) or as given
      acc[k] = (a ?? 1) + (v - 1) * w;
      continue;
    }
    if (a) for (let i = 0; i < 3; i++) a[i] += v[i] * w;
    else acc[k] = [v[0] * w, v[1] * w, v[2] * w];
  }
}
// a time below 0 is seconds before the strike: wt is how long the whole warning lasts
const when = (k, wt) => (k < 0 && wt ? 1 + k / wt : k);
function sample(acc, l0, x, from, wt) {
  const l = wt ? l0.map((k) => [when(k[0], wt), k[1], k[2]]) : l0;
  let a = l[0],
    b = null;
  if (x < a[0]) {
    const u = ease[a[2] || 'io'](Math.max(0, x / (a[0] || 1e-6)));
    addPose(acc, from || zero, 1 - u);
    addPose(acc, a[1], u);
    return;
  }
  for (let i = 1; i < l.length; i++) {
    if (l[i][0] > x) {
      b = l[i];
      break;
    }
    a = l[i];
  }
  if (!b) return addPose(acc, a[1], 1);
  const u = ease[b[2] || 'io']((x - a[0]) / (b[0] - a[0] || 1e-6));
  addPose(acc, a[1], 1 - u);
  addPose(acc, b[1], u);
}

/* ── two-bone limbs: the upper bone's joint, the lower bone's joint and the end, solved to reach a point ── */
// tgt is in the space of the upper bone's parent; hint says which way the middle joint should push out
function basis(out, dir, hint) {
  by.copy(dir).negate();
  bx.crossVectors(by, hint);
  if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0);
  bx.normalize();
  bz.crossVectors(bx, by);
  m3.makeBasis(bx, by, bz);
  return out.setFromRotationMatrix(m3);
}
function reach(up, lo, endP, tgt, hint, w, rest) {
  const l1 = lo.p0.length(),
    l2 = endP.length();
  t1.copy(tgt).sub(up.o.position);
  const d = Math.min(Math.max(t1.length(), Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.998);
  t1.normalize();
  t2.copy(hint).addScaledVector(t1, -hint.dot(t1));
  if (t2.lengthSq() < 1e-6) t2.set(0, 0, 1);
  t2.normalize();
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  t3.copy(t1).multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)); // along the upper bone
  t4.copy(t1).multiplyScalar(d).addScaledVector(t3, -l1).normalize(); // along the lower bone
  if (rest) Z.copy(rest);
  else Z.set(0, 0, 1);
  basis(q1, t3, t2);
  basis(q2, X.copy(lo.p0).normalize(), Z);
  q1.multiply(q2.invert());
  basis(q3, t4, t2);
  basis(q2, X.copy(endP).normalize(), Z);
  q3.multiply(q2.invert()); // the lower bone's turn in the parent's space
  q2.copy(q1).invert().multiply(q3);
  if (w >= 0.999) {
    up.o.quaternion.copy(q1);
    lo.o.quaternion.copy(q2);
  } else {
    up.o.quaternion.slerp(q1, w);
    lo.o.quaternion.slerp(q2, w);
  }
}
// a bone's matrix in the figure's own space (before its place and size in the world)
function own(f, o, out) {
  o.updateMatrix();
  out.copy(o.matrix);
  for (let p = o.parent; p && p !== f.g; p = p.parent) {
    p.updateMatrix();
    out.premultiply(p.matrix);
  }
  return out;
}

const sprg = (s, i, to, w, z, dt) => {
  s.v[i] += ((to - s.r[i]) * w * w - 2 * z * w * s.v[i]) * dt;
  s.r[i] += s.v[i] * dt;
  return s.r[i];
};
const legO = V(),
  hintF = V(0, 0, 1),
  hintA = V();

/** one frame. c: { an, st, q } from the enemy: the attack's name, its state and how far its warning has run (0..1) */
export function stepPuppet(f, dt, c = {}) {
  dt = Math.min(dt, 1 / 30);
  const R = f.rig0,
    B = f.B,
    yaw = f.g.rotation.y,
    cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    st = c.st || 'idle',
    clip = R.clips?.[c.an] || (R.clips && R.clips[R.other || Object.keys(R.clips)[0]]), // an Order in the duel, say, has no clip of its own
    acting = clip && ['wind', 'act', 'xact', 'charge', 'dive'].includes(st);
  f.t += dt;
  // speed over the ground, in the body's own directions and sizes
  const lx = (f.vx * cy - f.vz * sy) / f.s,
    lz = (f.vx * sy + f.vz * cy) / f.s,
    k = Math.min(1, dt * 9),
    ax = (lx - f.lv.x) / dt,
    az = (lz - f.lv.z) / dt;
  f.lv.x += (lx - f.lv.x) * k;
  f.lv.z += (lz - f.lv.z) * k;
  const sp = Math.hypot(f.lv.x, f.lv.z),
    yr = f.py == null ? 0 : Math.atan2(Math.sin(yaw - f.py), Math.cos(yaw - f.py)) / dt;
  f.py = yaw;
  f.yr = (f.yr || 0) + (yr - (f.yr || 0)) * k;
  f.mv += ((sp > 0.15 ? 1 : 0) - f.mv) * Math.min(1, dt * 10);
  // which clip, and where in it
  if (st !== f.st || c.an !== f.an) {
    if (st === 'wind') {
      f.hitT = -1;
      f.evq = -1;
    } else if (f.st === 'wind' && acting) {
      f.hitT = 0;
      f.evh = -1;
    }
    f.st = st;
    f.an = c.an;
  }
  const acc = {};
  R.stand && addPose(acc, R.stand, 1);
  const free =
    acting && !clip.keep
      ? (f.aw = Math.max(0, (f.aw ?? 1) - dt * 9))
      : (f.aw = Math.min(1, (f.aw ?? 1) + dt * 4));
  R.idle?.(f.t, (p, w = 1) => addPose(acc, p, w * free * (1 - f.mv * 0.7)), f, c);
  // the walk
  const str = (R.stride || 1) * (1 + 0.1 * sp);
  if (f.mv > 0.01) {
    const was = f.gait;
    f.gait += (sp * dt) / str;
    if (R.legs && f.mv > 0.5)
      for (const l of R.legs) {
        const e = 1 - l.off;
        if (Math.floor(was - e) !== Math.floor(f.gait - e)) f.on?.(f, 'step', l.foot, sp);
      }
    R.walk?.(f.gait, (p, w = 1) => addPose(acc, p, w * f.mv), f, sp);
  }
  if (acting) {
    if (st === 'wind') {
      sample(acc, clip.w, c.q, null, c.wt || 1);
      for (const [k0, n] of clip.ev || []) {
        const q = when(k0, c.wt || 1);
        if (q > f.evq && q <= c.q) f.on?.(f, n, c.an, c);
      }
      f.evq = c.q;
    } else if (clip.h) {
      f.hitT = Math.max(0, f.hitT) + dt;
      sample(acc, clip.h, f.hitT, clip.w.at(-1)[1]);
      for (const [t, n] of clip.hv || []) if (t > f.evh && t <= f.hitT) f.on?.(f, n, c.an, c);
      f.evh = f.hitT;
    }
  } else if (R.moods?.[st]) R.moods[st](f.t, (p, w = 1) => addPose(acc, p, w), f, c);
  c.pose && addPose(acc, c.pose, 1);
  // a blow: the body jolts
  if (f.fl > f.pf + 0.02) {
    f.root.kv -= 2.2 * (R.jolt ?? 1);
    for (const n of ['chest', 'head', 'body']) if (B[n]) B[n].v[0] -= 5 * (R.jolt ?? 1);
  }
  f.pf = f.fl;
  // springs: firm in an attack, softer otherwise; loose for the soft bones, which the body's own motion throws about
  const firm = acting ? (st === 'wind' ? 26 : 46) : 16,
    n = Math.max(1, Math.ceil(dt / 0.009)),
    h = dt / n,
    r = f.root,
    a0 = acc.root || [0, 0, 0],
    ap = acc['root@'] || [0, 0, 0],
    kk = acc['root*'] ?? 1,
    pvy = r.pv[1];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      sprg(r, j, a0[j] * D2R, firm, 0.85, h);
      r.pv[j] += ((ap[j] - r.p[j]) * firm * firm - 1.7 * firm * r.pv[j]) * h;
      r.p[j] += r.pv[j] * h;
    }
    r.kv += ((kk - r.k) * 400 - 14 * r.kv) * h;
    r.k += r.kv * h;
    for (const id in B) {
      const q = B[id],
        a = acc[id] || zero;
      let x = (a[0] || 0) * D2R,
        y = (a[1] || 0) * D2R,
        z = (a[2] || 0) * D2R;
      if (q.lag) {
        const [, , gx = 0, gz = 0, gy = 0] = q.lag;
        x += gx * (Math.max(-30, Math.min(30, az)) * 0.012 + (r.pv[1] - 0) * 0.12 + r.v[0] * 0.1);
        z += gz * (Math.max(-30, Math.min(30, ax)) * 0.012 + f.yr * 0.05 + r.v[2] * 0.1);
        y += gy * (-f.yr * 0.09 - r.v[1] * 0.1);
      }
      const w = q.lag ? q.w : firm * (q.wk || 1);
      sprg(q, 0, x, w, q.z, h);
      sprg(q, 1, y, w, q.z, h);
      sprg(q, 2, z, w, q.z, h);
    }
  }
  const ks = 1 / Math.sqrt(Math.max(0.3, r.k));
  f.b.position.set(r.p[0], r.p[1], r.p[2]);
  f.b.rotation.set(r.r[0], r.r[1], r.r[2]);
  f.b.scale.set(ks, r.k, ks);
  for (const id in B) {
    const q = B[id],
      p = acc[id + '@'],
      s = acc[id + '*'];
    q.o.rotation.set(q.r[0], q.r[1], q.r[2]);
    if (!q.planted && (p || q.pz)) {
      q.pp ||= [0, 0, 0];
      let z = 0;
      for (let j = 0; j < 3; j++) {
        q.pp[j] += ((p ? p[j] : 0) - q.pp[j]) * Math.min(1, dt * (acting ? 34 : 14));
        z += Math.abs(q.pp[j]);
      }
      q.o.position.set(q.p0.x + q.pp[0], q.p0.y + q.pp[1], q.p0.z + q.pp[2]);
      q.pz = p || z > 1e-3;
    }
    if (s != null || q.sz) {
      q.k = (q.k ?? 1) + ((s ?? 1) - (q.k ?? 1)) * Math.min(1, dt * 18);
      q.o.scale.setScalar(Math.max(0.001, q.k));
      q.sz = Math.abs(q.k - 1) > 1e-3;
    }
  }
  if (R.legs) feet(f, acc, sp, str, dt);
  if (R.grips) hands(f, acc);
  R.after?.(f, dt, c, acc);
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
function feet(f, acc, sp, str, dt) {
  const R = f.rig0,
    B = f.B,
    duty = Math.max(0.36, (R.duty || 0.62) - sp * 0.03),
    dx = sp > 0.05 ? f.lv.x / sp : 0,
    dz = sp > 0.05 ? f.lv.z / sp : 1;
  for (const l of R.legs) {
    const up = B[l.up],
      lo = B[l.lo],
      ft = B[l.foot],
      p = (((f.gait + l.off) % 1) + 1) % 1,
      half = (str * duty) / 2;
    let along,
      y = 0,
      pit = 0;
    if (p < duty) along = half * (1 - (2 * p) / duty);
    else {
      const u = (p - duty) / (1 - duty);
      along = half * (-1 + 2 * ease.io(u));
      y = Math.sin(u * Math.PI) * (R.lift || 0.16);
      pit = Math.sin(u * Math.PI * 2) * (R.roll ?? 0.5);
    }
    const o = acc[l.foot + '@'] || [0, 0, 0],
      fr = acc[l.foot] || [0, 0, 0],
      w = f.mv;
    legO.set(
      ft.rest[0] + o[0] + along * dx * w,
      ft.rest[1] + o[1] + y * w,
      ft.rest[2] + o[2] + along * dz * w,
    );
    ft.now ||= legO.clone();
    ft.now.lerp(legO, w > 0.5 ? 1 : Math.min(1, dt * 26));
    own(f, up.o.parent, m1);
    m2.copy(m1).invert();
    t1.copy(ft.now).applyMatrix4(m2);
    legO.copy(t1);
    hintA.copy(l.hint || hintF).transformDirection(m2);
    reach(up, lo, ft.p0, legO, hintA, 1, l.hint || hintF); // knees keep to the side they were modelled on
    // the sole stays flat to the ground, but for the roll of the step
    own(f, lo.o, m1);
    q1.setFromRotationMatrix(m1.extractRotation(m1)).invert();
    E.set(pit * w + fr[0] * D2R, fr[1] * D2R, fr[2] * D2R);
    ft.o.quaternion.copy(q1).multiply(q2.setFromEuler(E));
  }
}
function hands(f, acc) {
  const B = f.B;
  for (const h of f.rig0.grips) {
    const w = Math.max(0, Math.min(1, acc[h.key] ?? 1));
    if (w <= 0.001) continue;
    const up = B[h.up],
      lo = B[h.lo],
      s = acc[h.key + '@'] || zero;
    own(f, B[h.to].o, m1);
    legO.set(h.at[0] + (s[0] || 0), h.at[1] + (s[1] || 0), h.at[2] + (s[2] || 0)).applyMatrix4(m1);
    own(f, up.o.parent, m2).invert();
    legO.applyMatrix4(m2);
    hintA.set(...(h.hint || [0, -0.6, -1]));
    q3.copy(lo.o.quaternion);
    reach(up, lo, B[h.hand].p0, legO, hintA, w);
    // the palm turns with the weapon
    if (h.turn) {
      own(f, lo.o, m2);
      q1.setFromRotationMatrix(m2.extractRotation(m2)).invert();
      q2.setFromRotationMatrix(m1.extractRotation(m1));
      E.set(h.turn[0] * D2R, h.turn[1] * D2R, h.turn[2] * D2R);
      q2.multiply(q3.setFromEuler(E));
      q1.multiply(q2);
      B[h.hand].o.quaternion.slerp(q1, w);
    }
  }
}
/** where a point of a bone is in the world now (for sparks, breath, thrown things) */
export function pointOf(f, bone, at = [0, 0, 0], out = V()) {
  f.g.updateMatrixWorld(true);
  return out.set(...at).applyMatrix4(f.B[bone].o.matrixWorld);
}

/* ── dying: the body folds in its own way, then sinks away ── */
const fallen = new Set();
function fall(f, dir) {
  if (f.rig0.burst) return false;
  f.dead = { t: 0, dir, life: f.rig0.life || 2.4 };
  f.m.emissive.setRGB(0, 0, 0);
  f.st = '';
  f.vx = f.vz = 0;
  fallen.add(f);
  return true;
}
export function stepFallen(dt) {
  for (const f of fallen) {
    const d = f.dead,
      R = f.rig0;
    d.t += dt;
    if (!f.g.parent || d.t > d.life + 0.8) {
      f.g.removeFromParent();
      f.m.dispose();
      fallen.delete(f);
      continue;
    }
    const acc = {};
    if (R.die) sample(acc, R.die, d.t);
    else {
      const u = ease.in(Math.min(1, d.t / 0.55));
      addPose(acc, { root: [-86, 0, 8], 'root@': [0, 0.12, -0.3] }, u);
    }
    stepPuppet(f, dt, { st: 'dead', pose: acc });
    const s = Math.max(0, (d.t - d.life) / 0.8);
    f.g.position.y = f.g.position.y * Math.max(0, 1 - dt * 6) - s * s * 0.02;
    if (s > 0) f.g.scale.setScalar(f.s * (1 - s * s));
  }
}
export { TAU };
