// Bounded stages: closed polygons in metres (x,z), with the maths a stage needs. Pure functions, nothing is drawn here.
// arenaShape(kind): the fixed floor of a boss arena. (The old chamberShape() templates are in archive/src/world/shapes.js;
// regular chambers are built from blocks by rooms.js.)
import { WILD } from './arenas/index.js';
const T = Math.PI * 2,
  sn = Math.sin,
  cs = Math.cos,
  area = (p) => {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      a += p[i][0] * q[1] - q[0] * p[i][1];
    }
    return a / 2;
  };
const segD = (x, z, e) => {
  const t = Math.max(0, Math.min(1, ((x - e.x0) * e.dx + (z - e.z0) * e.dz) / (e.l * e.l || 1))),
    px = e.x0 + e.dx * t,
    pz = e.z0 + e.dz * t;
  return [Math.hypot(x - px, z - pz), px, pz];
};
export class Shape {
  constructor(poly, o = {}) {
    if (area(poly) < 0) poly = poly.slice().reverse();
    Object.assign(this, {
      poly,
      n: poly.length,
      kind: o.kind || '',
      arena: !!o.arena,
      verts: o.verts || null,
    });
    this.E = poly.map((p, i) => {
      const q = poly[(i + 1) % poly.length],
        dx = q[0] - p[0],
        dz = q[1] - p[1],
        l = Math.hypot(dx, dz) || 1e-6;
      return { x0: p[0], z0: p[1], dx, dz, l, nx: dz / l, nz: -dx / l, tx: dx / l, tz: dz / l };
    }); // nx,nz: outward normal
    let c = 0;
    this.cum = this.E.map((e) => {
      const v = c;
      c += e.l;
      return v;
    });
    this.per = c;
    this.x0 = Math.min(...poly.map((p) => p[0]));
    this.x1 = Math.max(...poly.map((p) => p[0]));
    this.z0 = Math.min(...poly.map((p) => p[1]));
    this.z1 = Math.max(...poly.map((p) => p[1]));
  }
  inside(x, z) {
    let k = false;
    const P = this.poly;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i],
        b = P[j];
      if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) k = !k;
    }
    return k;
  }
  edge(x, z) {
    let d = 1e9,
      bx = 0,
      bz = 0,
      be = null;
    for (const e of this.E) {
      const [h, px, pz] = segD(x, z, e);
      if (h < d) {
        d = h;
        bx = px;
        bz = pz;
        be = e;
      }
    }
    return { d, x: bx, z: bz, e: be };
  }
  depth(x, z) {
    if (x < this.x0 - 0.01 || x > this.x1 + 0.01 || z < this.z0 - 0.01 || z > this.z1 + 0.01) {
      const e = this.edge(x, z);
      return -e.d;
    }
    const e = this.edge(x, z);
    return this.inside(x, z) ? e.d : -e.d;
  } // metres inside the edge (negative outside)
  pull(x, z, m = 0) {
    if (this.depth(x, z) >= m) return { x, z };
    const b = this.edge(x, z);
    return { x: b.x - b.e.nx * m, z: b.z - b.e.nz * m };
  } // the nearest point at least m inside
  at(t) {
    t = ((t % this.per) + this.per) % this.per;
    let i = this.n - 1;
    while (this.cum[i] > t) i--;
    const e = this.E[i],
      u = t - this.cum[i];
    return {
      x: e.x0 + e.tx * u,
      z: e.z0 + e.tz * u,
      nx: e.nx,
      nz: e.nz,
      tx: e.tx,
      tz: e.tz,
      a: Math.atan2(e.nx, e.nz),
    };
  } // a point on the edge: outward normal, tangent, and the angle of the normal
  ray(a) {
    const dx = sn(a),
      dz = cs(a);
    for (let d = 0; d < 90; d += 0.4) if (!this.inside(dx * d, dz * d)) return d - 0.2;
    return 90;
  }
  offset(d) {
    const P = this.poly,
      n = this.n,
      out = P.map((p, i) => {
        const a = this.E[(i + n - 1) % n],
          b = this.E[i],
          k = Math.max(0.35, 1 + a.nx * b.nx + a.nz * b.nz);
        return [p[0] + ((a.nx + b.nx) / k) * d, p[1] + ((a.nz + b.nz) / k) * d];
      });
    return new Shape(out, { kind: this.kind, arena: this.arena });
  } // grown outward by d (shrunk if negative)
  walk(d, step, f) {
    const s = d ? this.offset(d) : this,
      m = Math.max(1, Math.round(s.per / step)),
      h = s.per / m;
    for (let i = 0; i < m; i++) {
      const q = s.at((i + 0.5) * h);
      f(q.a, q.x, q.z, i, h, q);
    }
  } // evenly spaced along the edge grown by d
  local() {
    const ox = this.ox || 0,
      oz = this.oz || 0;
    return ox || oz
      ? new Shape(
          this.poly.map((p) => [p[0] - ox, p[1] - oz]),
          {
            kind: this.kind,
            arena: this.arena,
            verts: this.verts && this.verts.map((p) => [p[0] - ox, p[1] - oz]),
          },
        )
      : this;
  }
  move(ox, oz) {
    const s = new Shape(
      this.poly.map((p) => [p[0] + ox, p[1] + oz]),
      {
        kind: this.kind,
        arena: this.arena,
        verts: this.verts && this.verts.map((p) => [p[0] + ox, p[1] + oz]),
      },
    );
    s.ox = ox;
    s.oz = oz;
    return s;
  }
  trace(g, px, pz) {
    g.beginPath();
    this.poly.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](px(p[0]), pz(p[1])));
    g.closePath();
  }
}
const ell = (ax, az, n, f = () => 1, o = 0) =>
  [...Array(n)].map((_, i) => {
    const t = o + (i / n) * T,
      k = f(t);
    return [sn(t) * ax * k, cs(t) * az * k];
  });
const chamf = (hx, hz, c) => [
  [-hx + c, -hz],
  [hx - c, -hz],
  [hx, -hz + c],
  [hx, hz - c],
  [hx - c, hz],
  [-hx + c, hz],
  [-hx, hz - c],
  [-hx, -hz + c],
];
// boss arenas, centred on the origin. The four older ones keep a 12.5 m disc clear in the middle, so every ring-shaped boss move still lands on the floor.
export function arenaShape(kind) {
  if (WILD[kind]) return new Shape(WILD[kind].poly(), { kind, arena: true }); // the mythic bosses' own ground (arenas/)
  if (kind === 'rex') return new Shape(chamf(15.5, 13.5, 1.4), { kind, arena: true }); // a rectangular studio stage
  if (kind === 'idol') return new Shape(ell(13.6, 17.6, 44), { kind, arena: true }); // a long oval, long axis along z
  if (kind === 'knight') return new Shape(chamf(14.6, 16, 2.6), { kind, arena: true }); // the tilting yard
  if (kind === 'witch') {
    let q = 7;
    const r = () => (q = (q * 9301 + 49297) % 233280) / 233280,
      R = [18, 17, 18.4, 16.9, 17.8],
      V = R.map((k, i) => {
        const a = Math.PI + (i * T) / 5;
        return [sn(a) * k, cs(a) * k];
      }),
      P = []; // an organic pentagon
    V.forEach((a, i) => {
      const b = V[(i + 1) % 5];
      for (let s = 0; s < 4; s++) {
        const u = s / 4,
          bump = s ? (r() - 0.45) * 1.7 : 0,
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = Math.hypot(dx, dz);
        P.push([a[0] + dx * u - (dz / l) * bump, a[1] + dz * u + (dx / l) * bump]);
      }
    });
    return new Shape(P, { kind, arena: true, verts: V });
  }
  return null;
}
