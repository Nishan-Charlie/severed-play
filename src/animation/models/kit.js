// Building blocks shared by every figure: geometry shorthands (s sphere, c cylinder, k cone, cp capsule, l lathe, t torus),
// painted faces, limbs, the smooth re-cut used on bosses (hi), gold banding and the shared paint colours.
import { THREE, weld, piece, RB, TAU, unindex } from '../../core/core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const s = (r, w = 18, h = 14) => new THREE.SphereGeometry(r, w, h),
  c = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n),
  k = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n),
  cp = (r, h) => new THREE.CapsuleGeometry(r, h, 5, 12),
  l = (p, n = 18) => {
    if (p[0][1] > p.at(-1)[1]) p = [...p].reverse();
    return new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      n,
    );
  },
  t = (r, w, a = TAU) => new THREE.TorusGeometry(r, w, 8, 22, a),
  H = Math.PI / 2;

// hair lock: a cone bent along its length

function lock(r, h, bend = 0.5, rs = 9, hs = 6) {
  const g = new THREE.ConeGeometry(r, h, rs, hs);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = (p.getY(i) + h / 2) / h;
    p.setZ(i, p.getZ(i) - bend * h * y * y);
  }
  g.computeVertexNormals();
  g.userData.lock = [r, h, bend];
  return g;
}
function blade(len, w, th = 0.035, tip = 0.25) {
  const q = new THREE.Shape();
  q.moveTo(-w / 2, 0);
  q.lineTo(-w / 2, len - tip);
  q.lineTo(0, len);
  q.lineTo(w / 2, len - tip);
  q.lineTo(w / 2, 0);
  const g = new THREE.ExtrudeGeometry(q, {
    depth: th,
    bevelEnabled: true,
    bevelThickness: th * 0.6,
    bevelSize: th * 0.5,
    bevelSegments: 1,
  });
  g.translate(0, 0, -th / 2);
  g.rotateX(H);
  g.rotateZ(H);
  return g;
}
function face(draw) {
  const v = document.createElement('canvas');
  v.width = v.height = 256;
  const g = v.getContext('2d');
  g.lineCap = 'round';
  g.lineJoin = 'round';
  draw(g);
  const x = new THREE.CanvasTexture(v);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 4;
  return x;
}

const eyes = (iris, brow, o = {}) =>
  face((g) => {
    for (const d of [-1, 1]) {
      const x = 128 + d * (o.gap || 44),
        y = 136;
      g.fillStyle = '#fffaf0';
      g.beginPath();
      g.ellipse(x, y, 19, o.narrow ? 17 : 25, 0, 0, TAU);
      g.fill();
      g.fillStyle = iris;
      g.beginPath();
      g.ellipse(x - d * 3, y + 2, 12.5, o.narrow ? 15 : 20, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#17121c';
      g.beginPath();
      g.ellipse(x - d * 3, y + 3, 6.5, 11, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x - d * 3 + 5, y - 7, 5, 0, TAU);
      g.fill();
      g.strokeStyle = '#1d1420';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(x - d * 20, y - (o.narrow ? 10 : 17));
      g.quadraticCurveTo(x + d * 2, y - (o.narrow ? 24 : 35), x + d * 25, y - (o.narrow ? 9 : 12));
      g.stroke();
      if (o.lash) {
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(x + d * 22, y - 14);
        g.lineTo(x + d * 32, y - 23);
        g.stroke();
      }
      g.strokeStyle = brow;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(x - d * 20, y - 44 + (o.stern || 0));
      g.lineTo(x + d * 22, y - 50);
      g.stroke();
    }
    g.strokeStyle = '#7a3b34';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(124, 168);
    g.lineTo(131, 171);
    g.stroke();
    g.beginPath();
    const m = o.smile ?? 0;
    g.moveTo(112, 194);
    g.quadraticCurveTo(128, 194 + m, 146, 192 - (o.smirk || 0));
    g.stroke();
    if (o.freckle) {
      g.fillStyle = '#a4593c';
      for (const [x, y] of [
        [62, 172],
        [74, 178],
        [84, 170],
        [172, 170],
        [182, 178],
        [194, 172],
      ]) {
        g.beginPath();
        g.arc(x, y, 3.4, 0, TAU);
        g.fill();
      }
    }
    if (o.scar) {
      g.strokeStyle = '#c7736a';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(186, 88);
      g.lineTo(170, 176);
      g.stroke();
    }
    if (o.paint) {
      g.strokeStyle = o.paint;
      g.lineWidth = 9;
      for (const d of [-1, 1]) {
        g.beginPath();
        g.moveTo(128 + d * 62, 166);
        g.lineTo(128 + d * 30, 172);
        g.stroke();
      }
    }
  });

const mask = (paint, o = {}) =>
  face((g) => {
    g.fillStyle = '#120c14';
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(128 + d * 16, 140);
      g.quadraticCurveTo(128 + d * 46, 96 + (o.sad || 0), 128 + d * 74, 112 + (o.sad || 0) * 1.6);
      g.quadraticCurveTo(128 + d * 52, 160, 128 + d * 16, 140);
      g.fill();
      g.fillStyle = o.eye || '#ffb52e';
      g.beginPath();
      g.arc(128 + d * 44, 130, 8.5, 0, TAU);
      g.fill();
      g.fillStyle = '#120c14';
    }
    g.strokeStyle = paint;
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(128, 30);
    g.lineTo(128, 96);
    g.stroke();
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(128 + d * 78, 150);
      g.lineTo(128 + d * 48, 196);
      g.stroke();
      g.beginPath();
      g.moveTo(128 + d * 30, 58);
      g.quadraticCurveTo(128 + d * 56, 58, 128 + d * 74, 84);
      g.stroke();
    }
    g.strokeStyle = '#120c14';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(98, 206);
    for (let i = 1; i < 7; i++) g.lineTo(98 + i * 10, i % 2 ? 196 : 210);
    g.stroke();
  });

const SK = { fair: '#f3c7a4', pale: '#eed8d2', brown: '#8b5438', tan: '#d79a6c', clay: '#7d7a86' };
const legs = (tr, bt, w = 1) => [
  [c(0.112 * w, 0.105 * w, 0.2), tr, [0, -0.1, 0]],
  [s(0.106 * w, 12, 10), tr, [0, -0.2, 0]],
  [c(0.1 * w, 0.112 * w, 0.2), tr, [0, -0.28, 0]],
  [c(0.125 * w, 0.115 * w, 0.16), bt, [0, -0.37, 0]],
  [RB(0.21 * w, 0.17, 0.36, 0.08), bt, [0, -0.51, 0.05]],
];

const arm = (sl, cu, sk, w = 1) => [
  [s(0.115 * w), sl, [0, 0, 0]],
  [c(0.098 * w, 0.106 * w, 0.18), sl, [0, 0, 0.08], [H, 0, 0]],
  [s(0.1 * w, 12, 10), sl, [0, 0, 0.172]],
  [c(0.092 * w, 0.098 * w, 0.17), sl, [0, 0, 0.255], [H, 0, 0]],
  [c(0.115 * w, 0.095 * w, 0.13), cu, [0, 0, 0.35], [H, 0, 0]],
  [s(0.082 * w), sk, [0, 0, 0.47], [0, 0, 0], [1, 0.9, 1.15]],
];

const skull = (sk, j = 1) => [
  [s(0.29, 22, 18), sk, [0, 0.27, 0], [0, 0, 0], [1, 1.04 * j, 0.98]],
  [c(0.09, 0.1, 0.14), sk, [0, -0.02, 0]],
  ...[-1, 1].map((d) => [s(0.065), sk, [d * 0.285, 0.25, -0.01], [0, 0, 0], [0.6, 1, 0.8]]),
];

const BONE = '#f0e6cc',
  Q3 = (w, h, d) => new THREE.BoxGeometry(w, h, d);

const bone_ = () => [
  [s(0.075), BONE],
  [c(0.04, 0.04, 0.34, 8), BONE, [0, 0, 0.17], [H, 0, 0]],
  [s(0.055), BONE, [0, 0, 0.33]],
  [c(0.09, 0.08, 0.09), '#3a2f4a', [0, 0, 0.33], [H, 0, 0]],
  [s(0.08), BONE, [0, 0, 0.46], [0, 0, 0], [1, 0.8, 1.1]],
];

function bent(r, h) {
  const g = new THREE.CapsuleGeometry(r, h, 6, 16),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setZ(i, p.getZ(i) + y * y * 0.28);
  }
  g.computeVertexNormals();
  return g;
}

// hero detail kits (Ren, Isolde, Kael): small low-poly pieces welded into each bone with the rest of the hero, so no extra draw calls

const ori = (v, f = [0, 1, 0]) => {
  const e = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(...f),
      new THREE.Vector3(...v).normalize(),
    ),
  );
  return [e.x, e.y, e.z];
};

const seg = (a, b, r, col, n = 5) => {
  const d = b.map((x, i) => x - a[i]);
  return [c(r, r, Math.hypot(...d), n), col, a.map((x, i) => (x + b[i]) / 2), ori(d)];
};

const tor = (r, w, n = 14) => new THREE.TorusGeometry(r, w, 4, n),
  wrap = (z, r, col, w = 0.014) => [new THREE.TorusGeometry(r, w, 4, 10), col, [0, 0, z]];

/* ───────── boss detail (appended): bosses are few and fill the screen, so their parts are re-cut smooth ───────── */
// hi(geometry): the same shape with more segments, bevelled rims where a cylinder or box had hard edges, and lathe profiles drawn through a
// centripetal Catmull-Rom curve. Sizes and positions stay put, so split() still cuts knees and elbows in the same places. Faceted on purpose
// (6 sides or fewer: spikes, gems, crests) stays faceted.
const V2 = THREE.Vector2;
function crv(pts, k = 3) {
  const n = pts.length;
  if (n < 3) return pts;
  const P = (i) =>
      i < 0
        ? pts[0].clone().multiplyScalar(2).sub(pts[1])
        : i >= n
          ? pts[n - 1]
              .clone()
              .multiplyScalar(2)
              .sub(pts[n - 2])
          : pts[i],
    o = [],
    d = (a, b) => Math.max(1e-3, Math.sqrt(a.distanceTo(b)));
  for (let i = 0; i < n - 1; i++) {
    const p0 = P(i - 1),
      p1 = P(i),
      p2 = P(i + 1),
      p3 = P(i + 2),
      t1 = d(p0, p1),
      t2 = t1 + d(p1, p2),
      t3 = t2 + d(p2, p3);
    for (let j = 0; j < k; j++) {
      const u = t1 + ((t2 - t1) * j) / k,
        L = (a, b, ta, tb) => a.clone().lerp(b, (u - ta) / (tb - ta)),
        A1 = L(p0, p1, 0, t1),
        A2 = L(p1, p2, t1, t2),
        A3 = L(p2, p3, t2, t3),
        q = L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2);
      q.x = Math.max(0, q.x);
      o.push(q);
    }
  }
  o.push(pts[n - 1].clone());
  return o;
}
// a cylinder as a lathe with rounded rims (so it shades smooth all the way round and the ink outline has no hard seam)
function bev(rt, rb, h, n = 20) {
  const y = h / 2,
    e = Math.min(
      0.03,
      h * 0.22,
      Math.min(rt, rb) > 0 ? Math.min(rt, rb) * 0.3 : Math.max(rt, rb) * 0.3,
    ),
    p = [new V2(0, -y)],
    arc = (cx, cy, a0, a1) => {
      for (let i = 0; i <= 2; i++) {
        const a = a0 + ((a1 - a0) * i) / 2;
        p.push(new V2(cx + Math.cos(a) * e, cy + Math.sin(a) * e));
      }
    };
  if (rb > e) arc(rb - e, -y + e, -H, 0);
  else p.push(new V2(rb, -y));
  if (rt > e) arc(rt - e, y - e, 0, H);
  else p.push(new V2(rt, y));
  p.push(new V2(0, y));
  return new THREE.LatheGeometry(p, n);
}
function hi(g) {
  const p = g.parameters || {},
    t = g.type;
  if (g.userData.hi) return g;
  let o = null;
  if (g.userData.lock) {
    const [r, h, b] = g.userData.lock;
    o = lock(r, h, b, 12, 6);
  } else if (t === 'SphereGeometry' && p.widthSegments > 6) {
    const w = Math.max(10, Math.min(22, Math.round(p.radius * 40) + 8));
    o = new THREE.SphereGeometry(
      p.radius,
      w,
      Math.round(w * 0.72),
      p.phiStart,
      p.phiLength,
      p.thetaStart,
      p.thetaLength,
    );
  } else if (t === 'CylinderGeometry' && p.radialSegments > 6)
    o =
      p.openEnded || p.thetaLength < TAU - 1e-3
        ? new THREE.CylinderGeometry(
            p.radiusTop,
            p.radiusBottom,
            p.height,
            20,
            p.heightSegments,
            p.openEnded,
            p.thetaStart,
            p.thetaLength,
          )
        : bev(p.radiusTop, p.radiusBottom, p.height);
  else if (t === 'ConeGeometry' && p.radialSegments > 6)
    o = new THREE.ConeGeometry(
      p.radius,
      p.height,
      16,
      Math.max(2, p.heightSegments),
      p.openEnded,
      p.thetaStart,
      p.thetaLength,
    );
  else if (t === 'LatheGeometry' && p.segments > 6)
    o = new THREE.LatheGeometry(
      crv(p.points),
      Math.min(32, Math.max(24, p.segments)),
      p.phiStart,
      p.phiLength,
    );
  else if (t === 'TorusGeometry')
    o = new THREE.TorusGeometry(
      p.radius,
      p.tube,
      p.tube < 0.03 ? 6 : 8,
      Math.max(8, Math.round((Math.min(48, Math.max(16, p.radius * 60)) * p.arc) / TAU)),
      p.arc,
    );
  else if (t === 'CapsuleGeometry')
    o = new THREE.CapsuleGeometry(
      p.radius,
      p.height,
      p.radius < 0.05 ? 3 : 5,
      Math.max(8, Math.min(16, Math.round(p.radius * 120) + 6)),
      1,
    );
  else if (t === 'RoundedBoxGeometry') {
    const m = Math.max(p.width, p.height, p.depth),
      n = Math.min(p.width, p.height, p.depth);
    o = new RoundedBoxGeometry(
      p.width,
      p.height,
      p.depth,
      m > 1.2 ? 3 : m > 0.25 ? 2 : 1,
      Math.min(Math.max(p.radius, n * 0.32), n / 2.01),
    );
  } // soft, pillowy corners
  else if (t === 'BoxGeometry')
    o = new RoundedBoxGeometry(
      p.width,
      p.height,
      p.depth,
      2,
      Math.min(p.width, p.height, p.depth) * 0.32,
    );
  if (!o) return g;
  o.userData.hi = 1;
  return o;
}
const HI = (q) => [hi(q[0]), ...q.slice(1)],
  hw = (l) => weld(l.map(HI));
// a plump limb: a lathe with round ends, radius r0 at the bottom and r1 at the top, h long, centred
function sau(r0, r1, h, n = 20) {
  const p = [];
  for (let i = 0; i <= 4; i++) {
    const a = -H + (i * H) / 4;
    p.push(new V2(Math.cos(a) * r0, -h / 2 + r0 + Math.sin(a) * r0));
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i * H) / 4;
    p.push(new V2(Math.cos(a) * r1, h / 2 - r1 + Math.sin(a) * r1));
  }
  const g = new THREE.LatheGeometry(p, n);
  g.userData.hi = 1;
  return g;
}
// gold that reads as metal under the toon ramp: each vertex is painted a band by how its normal meets a fixed key light (deep, mid, bright,
// a pale glint), on top of the real lighting and the rim. Only the gold colours below are banded.
const KEY = new THREE.Vector3(0.35, 0.8, 0.48).normalize(),
  GBAND = [
    [0.5, 0],
    [0.74, 0],
    [1, 0],
    [1, 0.42],
  ],
  GILT = new Set(['#e0b040', '#a8782a', '#ffd76a', '#ffc23a', '#d99a1e', '#ffd35a']),
  WHT = new THREE.Color(1, 0.97, 0.86);
function gild(g) {
  const N = g.attributes.normal,
    C = g.attributes.color,
    c = new THREE.Color();
  for (let i = 0; i < N.count; i++) {
    const d = N.getX(i) * KEY.x + N.getY(i) * KEY.y + N.getZ(i) * KEY.z,
      b = GBAND[d > 0.84 ? 3 : d > 0.28 ? 2 : d > -0.3 ? 1 : 0];
    c.fromArray(C.array, i * 3)
      .multiplyScalar(b[0])
      .lerp(WHT, b[1])
      .toArray(C.array, i * 3);
  }
  return g;
}
const gw = (l) =>
  mergeGeometries(
    l.map((q) => {
      const g = piece(HI(q));
      return GILT.has(q[1]) ? gild(g) : g;
    }),
  );
const RXP = '#ff5ec4',
  RXD = '#2b2233',
  RXC = '#22e6ff',
  GLD = '#e0b040',
  GLD2 = '#a8782a',
  GLD3 = '#ffd76a';
const ringOf = (n, r, y, f) =>
  [...Array(n)].map((_, i) =>
    f((i / n) * TAU, Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r, i),
  );

export {
  H,
  s,
  k,
  ori,
  c,
  lock,
  seg,
  blade,
  face,
  Q3,
  tor,
  wrap,
  eyes,
  l,
  skull,
  SK,
  t,
  arm,
  legs,
  cp,
  BONE,
  bone_,
  bent,
  mask,
  hw,
  HI,
  GLD3,
  gw,
  RXC,
  RXP,
  RXD,
  ringOf,
  sau,
  V2,
  GLD2,
  GLD,
};
/** a baked vertex-coloured model (an entry of bosses.json or foes.json) as a part ready to draw with ink, optionally moved */
export function bakedPart(d, p, r, sc) {
  const b = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer),
    I = d.i && b(d.i, Uint16Array), // stored indexed (tools/optimize_baked.mjs), expanded back to triangles here
    u = unindex(b(d.p, Int16Array), I, 3),
    nn = unindex(b(d.n, Int8Array), I, 3),
    cc = unindex(b(d.c, Uint8Array), I, 3),
    n = u.length,
    P = new Float32Array(n),
    N = new Float32Array(n),
    C = new Float32Array(n),
    col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    P[i] = (u[i] / 32767) * d.scale;
    N[i] = nn[i] / 127;
  }
  for (let i = 0; i < n; i += 3) {
    col.setRGB(cc[i] / 255, cc[i + 1] / 255, cc[i + 2] / 255, THREE.SRGBColorSpace);
    col.toArray(C, i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const o = piece([g, '#fff', p, r, sc]);
  o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return o;
}
