// Shared by the natural arenas: outlines from a few radii, and banks of earth that rise round the floor at their own heights.
import { THREE } from '../../core/core.js';
const TAU = Math.PI * 2;
const wrap = (a) => ((a % TAU) + TAU) % TAU;
/** a smooth closed curve through [degrees, value] pairs; 0 is the near side (+z), 90 the right (+x) */
export function round(pts) {
  const P = pts.map(([d, r]) => [(d * TAU) / 360, r]).sort((a, b) => a[0] - b[0]),
    n = P.length;
  return (a) => {
    a = wrap(a);
    let i = n - 1;
    for (let k = 0; k < n; k++) if (P[k][0] <= a) i = k;
    if (a < P[0][0]) i = n - 1;
    const at = (k) => {
        const q = P[((k % n) + n) % n];
        return [q[0] + Math.floor(k / n) * TAU, q[1]];
      },
      b = at(i),
      c = at(i + 1),
      a0 = a < b[0] ? a + TAU : a,
      u = (a0 - b[0]) / (c[0] - b[0]),
      y0 = at(i - 1)[1],
      y3 = at(i + 2)[1];
    return (
      0.5 *
      (2 * b[1] +
        (c[1] - y0) * u +
        (2 * y0 - 5 * b[1] + 4 * c[1] - y3) * u * u +
        (3 * b[1] - y0 - 3 * c[1] + y3) * u * u * u)
    );
  };
}
export const outline = (r, n = 72) =>
  [...Array(n)].map((_, i) => {
    const a = (i / n) * TAU,
      // small bites and bulges, so the edge never runs smooth
      k = r(a) + 0.22 * Math.sin(a * 11 + 1.3) + 0.16 * Math.sin(a * 23 + 4);
    return [Math.sin(a) * k, Math.cos(a) * k];
  });
/** the ground outside the floor: tall(a) is how high it stands on that side, step(a) how many terraces it climbs in (0: a slope) */
export function banks({ shape, tall, step = () => 0, reach = 15, col }) {
  const M = 132,
    D = [-0.5, 0.15, 0.7, 1.5, 2.6, 4, 6, 8.5, 11.5, reach],
    R = [...Array(M)].map((_, i) => shape.ray((i / M) * TAU)),
    rad = (a) => {
      const u = (wrap(a) / TAU) * M,
        i = Math.floor(u) % M,
        f = u - Math.floor(u);
      return R[i] * (1 - f) + R[(i + 1) % M] * f;
    },
    height = (x, z) => {
      const a = Math.atan2(x, z),
        d = Math.hypot(x, z) - rad(a);
      if (d <= 0) return 0;
      const H = tall(a),
        n = step(a),
        bump = 0.18 * Math.sin(x * 1.3 + z * 0.7) + 0.14 * Math.sin(z * 1.9 - x * 0.6);
      let u = Math.min(1, d / (2.2 + H * 0.9));
      u = u * u * (3 - 2 * u);
      if (n) {
        const v = Math.min(0.999, d / 9) * n;
        u = (Math.floor(v) + Math.min(1, (v % 1) * 7)) / n;
      }
      return Math.max(0, H * u + bump * Math.min(1, d * 0.7) * Math.min(1, H));
    },
    pos = [],
    cl = [],
    ix = [],
    C = new THREE.Color();
  for (let i = 0; i <= M; i++)
    for (const d of D) {
      const a = (i / M) * TAU,
        r = rad(a) + d,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      pos.push(x, d < 0 ? -0.05 : height(x, z) + 0.05, z);
    }
  const n = D.length;
  for (let i = 0; i < M; i++)
    for (let j = 0; j < n - 1; j++) {
      const p = i * n + j;
      ix.push(p, p + 1, p + n, p + 1, p + n + 1, p + n);
    }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) {
    C.set(col(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], N.getY(i), i % n));
    cl.push(C.r, C.g, C.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
  return { g, height, rad };
}
/** paint helpers for a floor canvas: metres in, soft irregular patches out */
export function brush(g, K, S) {
  const blot = (x, z, r, c, al = 1, sq = 0.7, rot = 0, wob = 0.18) => {
    g.globalAlpha = al;
    g.fillStyle = c;
    g.beginPath();
    const o = Math.random() * 9;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU,
        k = r * (1 + wob * Math.sin(a * 3 + o) + wob * 0.6 * Math.sin(a * 5 + o * 2)),
        u = Math.sin(a) * k,
        v = Math.cos(a) * k * sq,
        X = x + u * Math.cos(rot) + v * Math.sin(rot),
        Z = z - u * Math.sin(rot) + v * Math.cos(rot);
      g[i ? 'lineTo' : 'moveTo'](K + X * S, K + Z * S);
    }
    g.fill();
    g.globalAlpha = 1;
  };
  const path = (pts, w, c, al = 1) => {
    g.globalAlpha = al;
    g.strokeStyle = c;
    g.lineWidth = w * S;
    g.beginPath();
    pts.forEach(([x, z], i) => {
      if (!i) return g.moveTo(K + x * S, K + z * S);
      const p = pts[i - 1];
      g.quadraticCurveTo(
        K + p[0] * S,
        K + p[1] * S,
        K + ((p[0] + x) / 2) * S,
        K + ((p[1] + z) / 2) * S,
      );
    });
    g.stroke();
    g.globalAlpha = 1;
  };
  return { blot, path };
}
