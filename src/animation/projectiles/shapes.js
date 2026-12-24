// The shapes the skill effects are made of. All are one unit big (radius 1, or 1 long), so an effect's size is the scale it draws them at.
import { THREE, TAU, weld } from '../../core/core.js';
import { part, put } from './engine.js';

// flat facets, as chipped stone and ice have
function facet(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}
// triangles from a list of corners
function soup(list) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  g.computeVertexNormals();
  return g;
}
/** A curved blade lying flat: the edge at radius 1, bulging towards +z, thinning to its tips. from and to: angles off +z. */
function crescent(from, to, n, wide, high, tipA = 1, tipB = 1) {
  const edge = [],
    back = [],
    row = (i) => {
      const k = i / n,
        a = from + (to - from) * k,
        w = Math.min(1, (k / 0.5) ** tipA, ((1 - k) / 0.5) ** tipB),
        at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r],
        t = Math.sin((Math.min(1, w) * Math.PI) / 2);
      return {
        edge: at(1, 0),
        up: at(1 - wide * t * 0.42, high * t),
        low: at(1 - wide * t * 0.42, -high * t),
        back: at(1 - wide * t, 0),
      };
    };
  for (let i = 0; i < n; i++) {
    const a = row(i),
      b = row(i + 1),
      quad = (l, p, q, r, s) => l.push(p, q, r, p, r, s);
    quad(edge, a.edge, b.edge, b.up, a.up);
    quad(edge, a.low, b.low, b.edge, a.edge);
    quad(back, a.up, b.up, b.back, a.back);
    quad(back, a.back, b.back, b.low, a.low);
  }
  return [
    [soup(edge), 0xffffff],
    [soup(back), 0x9fb4c4],
  ];
}
/** A tapering tube along points [x, y, z, radius]. */
function horn(points, sides = 5) {
  const l = [],
    ring = points.map(([x, y, z, r], i) => {
      const a = new THREE.Vector3(...points[Math.max(0, i - 1)].slice(0, 3)),
        b = new THREE.Vector3(...points[Math.min(points.length - 1, i + 1)].slice(0, 3)),
        q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          b.sub(a).normalize(),
        );
      return Array.from({ length: sides }, (_, j) => {
        const u = (j / sides) * TAU;
        return new THREE.Vector3(Math.cos(u) * r, 0, -Math.sin(u) * r)
          .applyQuaternion(q)
          .add(new THREE.Vector3(x, y, z))
          .toArray();
      });
    });
  for (let i = 0; i < ring.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides,
        [a, b, c, d] = [ring[i][j], ring[i][k], ring[i + 1][k], ring[i + 1][j]];
      l.push(a, b, c, a, c, d);
    }
  return soup(l);
}
const ico = (d = 1) => new THREE.IcosahedronGeometry(1, d),
  flatDisc = (n) => new THREE.CircleGeometry(1, n).rotateX(-Math.PI / 2);

/** the thrown crescent, and the same without an outline for its after-images */
const bladeG = crescent(-1.25, 1.25, 14, 0.5, 0.13, 0.8, 0.8);
export const BLADE = part(weld(bladeG), 24),
  GHOST = part(weld(bladeG), 80, false);
/** a long sweep, thick at its head (+angle) and drawn out to nothing at its tail */
const sweepG = crescent(-2.6, 1.5, 30, 0.24, 0.07, 0.7, 0.16);
export const SWEEP = part(weld(sweepG), 48),
  SWEEP_GHOST = part(weld(sweepG), 32, false);
export const BALL = part(weld([[new THREE.SphereGeometry(1, 10, 7), 0xffffff]]), 90),
  PUFF = part(weld([[ico(1), 0xffffff]]), 260, false);
export const DISC = part(weld([[flatDisc(30), 0xffffff]]), 60, false, true);
/** a low ridge whose foot is exactly at radius 1 */
export const RIDGE = part(
  weld([
    [
      new THREE.LatheGeometry(
        [
          [1, 0],
          [0.97, 0.9],
          [0.945, 1],
          [0.91, 0.45],
          [0.87, 0],
        ].map((p) => new THREE.Vector2(...p)),
        36,
      ),
      0xffffff,
    ],
  ]),
  24,
  false,
);
export const HOOP = part(
  weld([[new THREE.TorusGeometry(0.955, 0.045, 5, 28).rotateX(Math.PI / 2), 0xffffff]]),
  60,
);
export const ROCK = part(weld([[facet(new THREE.DodecahedronGeometry(1, 0)), 0xffffff]]), 170);
/** ice: a crystal standing on y 0, 1 tall */
export const SHARD = part(
  weld([
    [facet(new THREE.CylinderGeometry(0.26, 0.17, 0.66, 5)), 0xffffff, [0, 0.33, 0]],
    [facet(new THREE.ConeGeometry(0.26, 0.34, 5)), 0xe8fbff, [0, 0.83, 0]],
    [
      facet(new THREE.CylinderGeometry(0.13, 0.1, 0.36, 5)),
      0xbfe0f4,
      [0.24, 0.16, 0.08],
      [0, 0, -0.5],
    ],
    [facet(new THREE.ConeGeometry(0.13, 0.2, 5)), 0xe8fbff, [0.37, 0.4, 0.08], [0, 0, -0.5]],
  ]),
  90,
);
/** stone: a spire standing on y 0, 1 tall */
export const SPIRE = part(
  weld([
    [facet(new THREE.CylinderGeometry(0.2, 0.36, 0.55, 5)), 0xd6d2cc, [0, 0.27, 0]],
    [facet(new THREE.ConeGeometry(0.2, 0.46, 5)), 0xffffff, [0.01, 0.77, 0]],
    [facet(new THREE.ConeGeometry(0.17, 0.5, 4)), 0xb9b2aa, [0.28, 0.22, 0.1], [0, 0.6, -0.35]],
    [facet(new THREE.ConeGeometry(0.15, 0.38, 4)), 0xc6c0b8, [-0.24, 0.17, -0.16], [0.3, 0, 0.4]],
  ]),
  64,
);
/** the ice bolt and splinters: long along z */
export const GEM = part(
  weld([
    [facet(new THREE.ConeGeometry(0.34, 0.62, 5).rotateX(Math.PI / 2)), 0xffffff, [0, 0, 0.31]],
    [facet(new THREE.ConeGeometry(0.34, 0.38, 5).rotateX(-Math.PI / 2)), 0xa9cfe6, [0, 0, -0.19]],
  ]),
  130,
);
/** a tongue of flame: round end at 0, tip at z -1 */
export const FLAME = part(
  weld([
    [
      horn(
        [
          [0, 0, 0.16, 0.12],
          [0, 0, 0, 0.3],
          [0, 0, -0.3, 0.26],
          [0, 0, -0.65, 0.12],
          [0, 0, -1, 0.004],
        ],
        7,
      ),
      0xffffff,
    ],
  ]),
  120,
  false,
);
/** a vine coiling up round the middle: rooted at radius 1, 1 tall */
const coil = Array.from({ length: 15 }, (_, i) => {
    const k = i / 14,
      a = k * 3.6,
      r = 1 - 0.5 * k;
    return [Math.cos(a) * r, k ** 0.85, Math.sin(a) * r, 0.17 * (1 - k * 0.85)];
  }),
  leafAt = (i, turn, up = 0.06) => [
    new THREE.OctahedronGeometry(0.2, 0),
    0xd8ffb0,
    [coil[i][0] * 1.14, coil[i][1] + up, coil[i][2] * 1.14],
    [0.3, turn, 0.4],
    [1.5, 0.28, 0.75],
  ];
export const VINE = part(
  weld([[horn(coil, 5), 0xffffff], leafAt(4, 0.5), leafAt(7, 2), leafAt(10, 3.4), leafAt(12, 5)]),
  36,
);
/** a rib standing at x 0, bowed out and then in towards -x, 1 tall */
export const RIB = part(
  weld([
    [
      horn(
        [
          [0, -0.15, 0, 0.085],
          [0.05, 0.2, 0, 0.075],
          [0.03, 0.5, 0, 0.065],
          [-0.08, 0.78, 0, 0.045],
          [-0.27, 1, 0, 0.004],
        ],
        5,
      ),
      0xffffff,
    ],
    [facet(new THREE.IcosahedronGeometry(0.12, 0)), 0xd9ccb2, [0, 0.02, 0]],
  ]),
  60,
);
/** a bony hand without its fingers, wrist down, palm towards +z */
export const PALM = part(
  weld([
    [new THREE.CylinderGeometry(0.07, 0.09, 0.8, 5), 0xe2d6bd, [-0.09, -0.38, 0]],
    [new THREE.CylinderGeometry(0.06, 0.08, 0.8, 5), 0xe2d6bd, [0.1, -0.38, 0]],
    [
      facet(new THREE.IcosahedronGeometry(0.17, 0)),
      0xd9ccb2,
      [0, 0.02, 0],
      [0, 0, 0],
      [1.3, 0.7, 0.9],
    ],
    [new THREE.BoxGeometry(0.5, 0.36, 0.16), 0xffffff, [0, 0.24, 0]],
  ]),
  12,
);
/** a finger, hinged at y 0 and hooked towards +z, 1 long */
export const FINGER = part(
  weld([
    [
      horn(
        [
          [0, 0, 0, 0.14],
          [0, 0.4, 0.03, 0.11],
          [0, 0.7, 0.16, 0.1],
          [0, 0.92, 0.42, 0.01],
        ],
        5,
      ),
      0xffffff,
    ],
    [facet(new THREE.IcosahedronGeometry(0.15, 0)), 0xe2d6bd, [0, 0.42, 0.04]],
  ]),
  52,
);
/** a leaf, and a plus sign facing the camera */
export const LEAF = part(
    weld([[new THREE.OctahedronGeometry(1, 0), 0xffffff, [0, 0, 0], [0, 0, 0], [0.5, 0.12, 1]]]),
    70,
    false,
  ),
  PLUS = part(
    weld([
      [new THREE.BoxGeometry(1, 0.34, 0.3), 0xffffff],
      [new THREE.BoxGeometry(0.34, 1, 0.3), 0xffffff],
    ]),
    40,
  );
/** a piece of a lightning bolt: from y 0 to 1 */
export const BOLT = part(
  weld([[new THREE.CylinderGeometry(1, 1, 1, 4).translate(0, 0.5, 0), 0xffffff]]),
  130,
);
/** a jagged crack lying flat, from z -0.5 to 0.5, about 1 wide */
const crackL = [
    [0.02, -0.5],
    [-0.42, -0.32],
    [-0.2, -0.12],
    [-0.5, 0.1],
    [-0.16, 0.3],
    [-0.1, 0.5],
  ],
  crackR = [
    [0.02, -0.5],
    [0.16, -0.34],
    [0.5, -0.14],
    [0.22, 0.08],
    [0.44, 0.3],
    [-0.1, 0.5],
  ],
  crackT = [];
for (let i = 0; i < 5; i++) {
  const p = ([x, z]) => [x, 0, z],
    [a, b, c, d] = [p(crackL[i]), p(crackR[i]), p(crackR[i + 1]), p(crackL[i + 1])];
  crackT.push(a, c, b, a, d, c);
}
export const CRACK = part(weld([[soup(crackT), 0xffffff]]), 110, false, true);
/** a throwing ring with three teeth, 1 in radius */
export const CHAKRAM = part(
  weld([
    [new THREE.TorusGeometry(0.62, 0.13, 5, 18).rotateX(Math.PI / 2), 0xffffff],
    [new THREE.TorusGeometry(0.44, 0.05, 4, 14).rotateX(Math.PI / 2), 0xb98a3a],
    ...[0, 1, 2].map((i) => {
      const a = (i / 3) * TAU;
      return [
        facet(new THREE.ConeGeometry(0.24, 0.62, 4)),
        0xfff4d0,
        [Math.sin(a + 0.25) * 0.8, 0, Math.cos(a + 0.25) * 0.8],
        [Math.PI / 2, 0, -(a + 1.1)],
        [1, 1, 0.4],
      ];
    }),
  ]),
  8,
);
/** a flat round patch */
export const disc = (y, r, color, glow, seen) =>
  put(DISC, 0, y, 0, 0, 0, 0, r, 1, r, color, glow, seen);
