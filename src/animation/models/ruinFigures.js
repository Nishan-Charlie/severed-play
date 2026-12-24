// The Ruins bosses: the Colossus of Old Posts, the Archivist and the Rootbound Warden.
import { THREE, toon, ink, mesh, scene, RB, rnd, rim } from '../../core/core.js';
import { skin } from '../../surface/skin.js';
import { Rig } from '../rig.js';
import { hw, s, GLD, lock, H, c, gw, ringOf, k, GLD3, sau, t, l, cp } from './kit.js';

/* ───────── the Ruins bosses (appended): the Colossus of Old Posts, the Archivist and the Rootbound Warden, plus their props ─────────
   Soft and rounded like Rex and the Idol: lathes, plump limbs (sau) and pillowy boxes, every part on its own pivot so enemies.js can drive it on rig.js springs.
   Walkers share the Idol's leg chain (hip to knee .62, knee to ankle .52, ankle .16 above the sole), so ruinAnim solves their feet the same way. */
const RUG = {},
  ST1 = '#a8a091',
  ST2 = '#857d70',
  ST3 = '#c9c1ae',
  MOS = '#6e8f48',
  MOS2 = '#58763a',
  RUN = '#7fe0ff',
  PAP = '#efe3c4',
  INKC = '#2b2233',
  BK1 = '#6b4b33',
  BK2 = '#533a28',
  BK3 = '#8a6a4a',
  LEF = '#4f8a3a',
  LEF2 = '#6aa848',
  CLAW = '#e8dcc0';
// props: a fallen chunk of masonry, three tomes, a quill, an index column (pillar walls), and the crown an elite wears
function ruinProps(P) {
  P.rock = hw([
    [s(0.55), '#9a9284', [0, 0, 0], [0, 0, 0], [1, 0.8, 0.95]],
    [s(0.32), '#b3ab9a', [0.25, 0.2, 0.15]],
    [s(0.26), MOS, [-0.1, 0.36, 0], [0, 0, 0], [1.2, 0.4, 1]],
    [RB(0.3, 0.04, 0.03, 0.015), INKC, [0, 0.05, 0.5]],
  ]);
  P.tome = ['#7a3a2a', '#2f5a4a', '#5a3a7a'].map((c) =>
    hw([
      [RB(0.42, 0.13, 0.56, 0.05), c, [0, 0, 0]],
      [RB(0.38, 0.1, 0.52, 0.02), PAP, [0.03, 0, 0]],
      [RB(0.07, 0.14, 0.42, 0.03), GLD, [-0.19, 0, 0]],
    ]),
  );
  P.quill = hw([
    [lock(0.08, 0.62, 0.25), '#f2ede0', [0, 0, 0], [H, 0, 0]],
    [c(0.014, 0.014, 0.72, 8), '#6a5040', [0, 0, 0.06], [H, 0, 0]],
  ]);
  P.column = hw([
    [c(0.48, 0.54, 2.8, 16), ST3, [0, 1.4, 0]],
    [RB(1.2, 0.26, 1.2, 0.08), ST2, [0, 0.13, 0]],
    [RB(1.16, 0.24, 1.16, 0.08), ST2, [0, 2.86, 0]],
    ...[0, 1, 2].map((i) => [RB(0.5, 0.05, 0.04, 0.02), INKC, [0, 0.9 + i * 0.5, 0.51]]),
    [s(0.3), MOS, [0.3, 2.98, 0.2], [0, 0, 0], [1.3, 0.4, 1]],
  ]);
  P.crown = gw([
    [c(0.2, 0.23, 0.13, 20), GLD, [0, 0, 0]],
    ...ringOf(5, 0.21, 0.13, (a, x, y, z) => [k(0.065, 0.2, 10), GLD3, [x, y, z]]),
    ...ringOf(5, 0.222, 0, (a, x, y, z, i) => [s(0.038), i % 2 ? '#ff4a4a' : '#4a8aff', [x, y, z]]),
  ]);
}
// the Colossus: a hill of old forum stone. A boulder of a body tiled with carved post tablets and pinned notes, moss on its shoulders, rune-lit eyes,
// gorilla arms that reach the floor and end in great round fists (each arm can be Severed off)
function colGeo() {
  if (RUG.col) return RUG.col;
  const o = (RUG.col = {}),
    CP = [
      [0, -0.1],
      [0.5, -0.06],
      [0.72, 0.18],
      [0.86, 0.55],
      [0.9, 0.9],
      [0.82, 1.18],
      [0.6, 1.36],
      [0.3, 1.46],
      [0, 1.48],
    ];
  o.thigh = hw([
    [s(0.3), ST2, [0, -0.02, 0]],
    [sau(0.27, 0.32, 0.66), ST1, [0, -0.3, 0]],
    [s(0.16), MOS, [0.12, -0.1, 0.2], [0, 0, 0], [1.2, 0.6, 0.8]],
  ]);
  o.shin = hw([
    [s(0.25), ST2, [0, 0, 0]],
    [s(0.2), ST3, [0, 0, 0.13], [0, 0, 0], [1, 1, 0.7]],
    [sau(0.3, 0.26, 0.52), ST1, [0, -0.26, 0]],
    [t(0.27, 0.05), ST2, [0, -0.47, 0], [H, 0, 0]],
  ]);
  o.foot = hw([
    [s(0.2), ST3, [0, 0.06, 0]],
    [s(0.32), ST2, [0, -0.01, 0.1], [0, 0, 0], [1.05, 0.5, 1.3]],
    ...[-1, 0, 1].map((i) => [s(0.1), ST3, [i * 0.15, -0.07, 0.46]]),
  ]);
  const note = (x, y, z, r) => [
    [RB(0.24, 0.26, 0.04, 0.015), PAP, [x, y, z], [0, r, rnd(-0.2, 0.2)]],
    [s(0.03), '#d8452f', [x, y + 0.09, z + Math.cos(r) * 0.03]],
  ];
  o.torso = hw([
    [l(CP, 40), ST1],
    [t(0.64, 0.08), ST2, [0, 0.06, 0], [H, 0, 0]],
    [RB(0.92, 0.64, 0.16, 0.07), ST3, [0, 0.86, 0.82], [-0.12, 0, 0]],
    ...[0, 1, 2, 3].map((i) => [
      RB(0.66 - (i % 2) * 0.18, 0.045, 0.04, 0.02),
      INKC,
      [-0.05, 1.06 - i * 0.13, 0.9],
      [-0.12, 0, 0],
    ]),
    [RB(0.16, 0.12, 0.05, 0.03), RUN, [0.3, 0.62, 0.88], [-0.12, 0, 0]],
    ...note(-0.62, 0.5, 0.55, -0.85),
    ...note(0.66, 0.38, 0.5, 0.9),
    ...note(0.2, 0.3, 0.78, 0.1),
    ...note(-0.3, 1.1, -0.75, Math.PI + 0.3),
    [s(0.5), MOS, [-0.2, 1.32, -0.25], [0, 0, 0], [1.4, 0.4, 1.1]],
    [s(0.3), MOS2, [0.4, 1.0, -0.65], [0, 0, 0], [1.2, 0.5, 0.5]],
    ...[-1, 1].flatMap((d) => [
      [s(0.44), ST2, [d * 0.86, 1.16, 0], [0, 0, 0], [1, 0.75, 1]],
      [s(0.3), MOS, [d * 0.9, 1.42, -0.05], [0, 0, 0], [1.1, 0.4, 1]],
      [RB(0.04, 0.34, 0.03, 0.02), RUN, [d * 0.42, 0.4, 0.74], [0, 0, d * 0.4]],
    ]),
  ]);
  o.head = hw([
    [s(0.36), ST1, [0, 0.26, 0.05], [0, 0, 0], [1.15, 0.95, 1.05]],
    [s(0.3), ST2, [0, 0.4, 0.2], [0, 0, 0], [1.3, 0.42, 0.7]],
    [s(0.33), MOS, [0, 0.5, -0.02], [0, 0, 0], [1.15, 0.5, 1.1]],
    [s(0.3), ST3, [0, 0.08, 0.16], [0, 0, 0], [1.1, 0.5, 0.85]],
    [RB(0.26, 0.04, 0.04, 0.02), INKC, [0, 0.1, 0.42]],
    ...[-1, 1].map((d) => [s(0.075), RUN, [d * 0.14, 0.3, 0.36], [0, 0, 0], [1.3, 0.7, 0.5]]),
    ...[-0.12, 0, 0.14].map((x) => [k(0.035, 0.16, 8), MOS2, [x, 0.62, -0.02], [0, 0, x]]),
  ]);
  o.arm = hw([
    [s(0.3), ST2, [0, 0, 0]],
    [sau(0.26, 0.3, 0.8), ST1, [0, -0.4, 0]],
    [t(0.28, 0.05), MOS2, [0, -0.22, 0], [H, 0, 0]],
    [s(0.24), ST2, [0, -0.8, 0]],
  ]);
  o.fore = hw([
    [sau(0.34, 0.27, 0.66), ST1, [0, -0.33, 0]],
    [t(0.32, 0.06), ST2, [0, -0.6, 0], [H, 0, 0]],
    [s(0.44), ST3, [0, -0.9, 0], [0, 0, 0], [1, 0.9, 1]],
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => [s(0.12), ST2, [i * 0.15, -1.02, 0.3]]),
    [s(0.16), MOS, [0.2, -0.78, -0.3], [0, 0, 0], [1, 0.5, 1]],
    ...note(0, -0.3, 0.3, 0),
  ]);
  return o;
}
// the Archivist: a floating keeper in a long robe, a deep hood with only round spectacles and a white beard showing, an open ledger held before it
// (its weak point) and a ring of tomes that circle it
function arcGeo() {
  if (RUG.arc) return RUG.arc;
  const o = (RUG.arc = {}),
    R1 = '#2e4756',
    R2 = '#243845',
    HAND = '#d9cfc0',
    AP = [
      [0, 0.02],
      [0.7, 0],
      [0.8, 0.1],
      [0.66, 0.5],
      [0.54, 0.95],
      [0.48, 1.3],
      [0.4, 1.55],
      [0.22, 1.68],
      [0, 1.7],
    ];
  o.torso = hw([
    [l(AP, 40), R1],
    [t(0.76, 0.05), GLD, [0, 0.06, 0], [H, 0, 0]],
    [t(0.53, 0.06), GLD, [0, 1.0, 0], [H, 0, 0]],
    [RB(0.3, 1.1, 0.05, 0.03), PAP, [0, 0.55, 0.66], [-0.13, 0, 0]],
    ...[0, 1, 2, 3, 4].map((i) => [
      RB(0.2, 0.03, 0.03, 0.012),
      INKC,
      [0, 0.95 - i * 0.18, 0.7],
      [-0.13, 0, 0],
    ]),
    ...[-1, 1].map((d) => [RB(0.12, 0.2, 0.02, 0.01), PAP, [d * 0.4, 0.86, 0.38], [0, d * 0.7, 0]]),
    [t(0.36, 0.08), R2, [0, 1.62, 0], [H, 0, 0]],
  ]);
  o.head = hw([
    [s(0.4), R2, [0, 0.32, -0.02], [0, 0, 0], [1, 1.12, 1.05]],
    [t(0.27, 0.05), R1, [0, 0.3, 0.3]],
    [s(0.28), '#0f151b', [0, 0.3, 0.12], [0, 0, 0], [1, 1.05, 0.8]],
    [s(0.2), '#ece6d8', [0, 0.1, 0.24], [0, 0, 0], [1.05, 1.6, 0.6]],
    [lock(0.18, 0.55, 0.5), R2, [0, 0.66, -0.12], [-0.5, 0, 0]],
    ...[-1, 1].flatMap((d) => [
      [s(0.055), '#ffd27a', [d * 0.11, 0.33, 0.33]],
      [t(0.085, 0.016), GLD, [d * 0.11, 0.33, 0.37]],
    ]),
    [c(0.012, 0.012, 0.06, 8), GLD, [0, 0.34, 0.37], [0, 0, H]],
  ]);
  o.arm = hw([
    [s(0.15), R1, [0, 0, 0]],
    [sau(0.13, 0.2, 0.62), R1, [0, -0.32, 0]],
    [t(0.19, 0.04), GLD, [0, -0.6, 0], [H, 0, 0]],
  ]);
  o.fore = hw([
    [s(0.1), HAND, [0, -0.08, 0]],
    ...[-1, 0, 1].map((i) => [cp(0.025, 0.08), HAND, [i * 0.05, -0.18, 0.03]]),
  ]);
  o.book = hw([
    ...[-1, 1].flatMap((d) => [
      [RB(0.62, 0.05, 0.48, 0.03), '#7a3a2a', [d * 0.31, 0, 0], [0, 0, -d * 0.2]],
      [RB(0.58, 0.07, 0.44, 0.03), PAP, [d * 0.3, 0.04, 0], [0, 0, -d * 0.2]],
    ]),
    ...[0, 1, 2].map((i) => [
      RB(0.4, 0.02, 0.03, 0.01),
      INKC,
      [0.32, 0.08, -0.12 + i * 0.12],
      [0, 0, -0.2],
    ]),
    [c(0.05, 0.05, 0.48, 10), '#7a3a2a', [0, -0.02, 0], [H, 0, 0]],
    [RB(0.04, 0.36, 0.01, 0.005), '#c93a3a', [0.05, -0.2, 0.2]],
  ]);
  o.tomes = hw(
    ringOf(4, 1.25, 0, (a, x, y, z, i) => [
      RB(0.2, 0.28, 0.08, 0.03),
      ['#7a3a2a', '#2f5a4a', '#5a3a7a', '#8a6a2a'][i],
      [x, y + Math.sin(i * 2.1) * 0.15, z],
      [0, a, 0.25],
    ]),
  );
  return o;
}
// the Rootbound Warden: a hunched beast of bark and moss, stone plates from the ruins grown into its shoulders, a wooden skull with glowing eyes and branch antlers,
// long vine-wrapped arms ending in claws, and a sapling growing from its back (its weak point)
function rootGeo() {
  if (RUG.root) return RUG.root;
  const o = (RUG.root = {}),
    RP = [
      [0, -0.1],
      [0.5, -0.05],
      [0.7, 0.2],
      [0.82, 0.55],
      [0.84, 0.9],
      [0.74, 1.15],
      [0.5, 1.3],
      [0, 1.36],
    ];
  o.thigh = hw([
    [s(0.3), BK2, [0, -0.02, 0]],
    [sau(0.28, 0.33, 0.66), BK1, [0, -0.3, 0]],
    [t(0.3, 0.05), MOS2, [0, -0.18, 0], [H, 0, 0]],
  ]);
  o.shin = hw([
    [s(0.25), BK2, [0, 0, 0]],
    [sau(0.27, 0.22, 0.52), BK1, [0, -0.26, 0]],
    [s(0.16), MOS, [0, -0.1, 0.18], [0, 0, 0], [1, 0.6, 0.6]],
  ]);
  o.foot = hw([
    [s(0.3), BK2, [0, -0.01, 0.1], [0, 0, 0], [1, 0.5, 1.2]],
    ...[-1, 0, 1].map((i) => [k(0.07, 0.22, 10), CLAW, [i * 0.14, -0.04, 0.46], [H, 0, 0]]),
  ]);
  const shroom = (x, y, z, k = 1) => [
    [c(0.04 * k, 0.05 * k, 0.12 * k, 10), PAP, [x, y, z]],
    [s(0.12 * k), '#c94a3a', [x, y + 0.07 * k, z], [0, 0, 0], [1, 0.5, 1]],
    [s(0.025 * k), PAP, [x + 0.05 * k, y + 0.11 * k, z + 0.03 * k]],
  ];
  o.torso = hw([
    [l(RP, 40), BK1],
    [s(0.8), MOS, [0, 1.05, -0.1], [0, 0, 0], [1.15, 0.5, 1.1]],
    ...ringOf(7, 0.78, 0.95, (a, x, y, z) => [s(0.22), LEF, [x, y, z], [0, 0, 0], [1.2, 0.6, 1.2]]),
    [t(0.2, 0.05), BK2, [0, 0.72, 0.8]],
    [s(0.15), '#ffb84a', [0, 0.72, 0.82], [0, 0, 0], [1, 1, 0.6]],
    ...[-1, 1].flatMap((d) => [
      [s(0.38), '#8f8a80', [d * 0.8, 1.12, 0], [0, 0, 0], [1, 0.6, 1]],
      [RB(0.04, 0.3, 0.03, 0.02), RUN, [d * 0.82, 1.0, 0.32], [0, 0, d * 0.3]],
      ...shroom(d * 0.6, 1.2, 0.25, d > 0 ? 1 : 0.8),
    ]),
    [RB(0.5, 0.3, 0.14, 0.06), '#8f8a80', [0, 0.35, 0.72], [-0.2, 0, 0]],
    [t(0.66, 0.05), LEF2, [0, 0.3, 0], [H, 0, 0.2]],
  ]);
  o.head = hw([
    [s(0.34), BK3, [0, 0.1, 0.05], [0, 0, 0], [1.1, 0.9, 1.1]],
    [s(0.24), BK1, [0, 0, 0.32], [0, 0, 0], [1, 0.75, 1.1]],
    [s(0.22), BK2, [0, -0.14, 0.25], [0, 0, 0], [1.1, 0.5, 1]],
    ...[-1, 1].flatMap((d) => [
      [s(0.04), INKC, [d * 0.08, 0.03, 0.56]],
      [s(0.07), '#c8ff6a', [d * 0.17, 0.18, 0.3], [0, 0, 0], [1.3, 0.8, 0.6]],
      [s(0.2), BK2, [d * 0.15, 0.27, 0.22], [0, 0, 0], [1.2, 0.5, 0.8]],
      [lock(0.06, 0.55, 0.6), BK2, [d * 0.22, 0.38, 0], [-0.4, 0, -d * 0.6]],
      [s(0.09), LEF, [d * 0.45, 0.7, -0.12]],
      [k(0.035, 0.1, 8), CLAW, [d * 0.08, -0.2, 0.44], [Math.PI, 0, 0]],
    ]),
  ]);
  o.arm = hw([
    [s(0.3), BK2, [0, 0, 0]],
    [sau(0.24, 0.28, 0.8), BK1, [0, -0.4, 0]],
    [t(0.26, 0.05), MOS2, [0, -0.25, 0], [H, 0, 0]],
    [t(0.25, 0.04), LEF2, [0, -0.55, 0], [H, 0, 0.3]],
    [s(0.23), BK2, [0, -0.8, 0]],
  ]);
  o.fore = hw([
    [sau(0.3, 0.24, 0.66), BK1, [0, -0.33, 0]],
    [t(0.28, 0.05), MOS2, [0, -0.5, 0], [H, 0, 0]],
    [s(0.33), BK2, [0, -0.82, 0], [0, 0, 0], [1.1, 0.8, 1.1]],
    ...[-1, 0, 1].map((i) => [
      k(0.07, 0.3, 10),
      CLAW,
      [i * 0.15, -1.04, 0.14],
      [Math.PI - 0.3, 0, 0],
    ]),
  ]);
  o.tree = hw([
    [c(0.07, 0.12, 0.9, 12), BK2, [0, 0.45, 0], [0.15, 0, 0]],
    [lock(0.05, 0.45, 0.4), BK2, [0.12, 0.6, 0], [0, 0, -0.9]],
    [lock(0.04, 0.4, 0.4), BK2, [-0.1, 0.7, 0], [0, 0, 0.9]],
    [s(0.34), LEF, [0, 1.0, 0.08]],
    [s(0.25), LEF2, [0.28, 0.82, 0.05]],
    [s(0.23), LEF, [-0.25, 0.88, -0.06]],
    [s(0.06), '#ffd27a', [0.1, 1.2, 0.25]],
  ]);
  return o;
}
// a Ruins boss figure: 'colossus' | 'archivist' | 'rootbound'. f.arms[0|1] lists the meshes of each arm (to Sever), f.book / f.tree are weak points, f.orb the tome ring.
export function ruinFigure(kind, scale = 1) {
  const G = kind === 'colossus' ? colGeo() : kind === 'archivist' ? arcGeo() : rootGeo(),
    S = { colossus: 1.7, archivist: 1.5, rootbound: 1.65 }[kind] * scale,
    g = new THREE.Group(),
    b = new THREE.Group(),
    m = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    wm = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    parts = [];
  g.add(b);
  g.scale.setScalar(S);
  const piv = (x, y, z, p) => {
      const o = new THREE.Group();
      o.position.set(x, y, z);
      p.add(o);
      return o;
    },
    add = (q, p, mat = m) => {
      const o = mesh(q, mat, 0, 0, 0, p);
      o.add(new THREE.Mesh(q, ink));
      parts.push(o);
      return o;
    };
  const f = {
    kind,
    g,
    b,
    m,
    wm,
    parts,
    s: S,
    fl: 0,
    pf: 0,
    t: rnd(9),
    walk: rnd(9),
    sp: {},
    vx: 0,
    vz: 0,
    cape: null,
    quad: false,
    wing: false,
    fm: { visible: false },
    arms: [[], []],
  };
  const arms = (sx, sy, sz, el, p) => {
    f.A = piv(-sx, sy, sz, p);
    f.B = piv(sx, sy, sz, p);
    f.AA = piv(0, -el, 0, f.A);
    f.BB = piv(0, -el, 0, f.B);
    f.arms[0].push(add(G.arm, f.A), add(G.fore, f.AA));
    f.arms[1].push(add(G.arm, f.B), add(G.fore, f.BB));
  };
  if (kind === 'archivist') {
    f.torso = piv(0, 0.55, 0, b);
    add(G.torso, f.torso);
    f.head = piv(0, 1.62, 0, f.torso);
    add(G.head, f.head);
    arms(0.46, 1.45, 0, 0.62, f.torso);
    f.book = piv(0, 1.05, 1.0, b);
    f.bookM = add(G.book, f.book, wm);
    f.orb = piv(0, 1.35, 0, b);
    add(G.tomes, f.orb, wm);
    f.rig = new Rig({
      legs: [],
      mode: 'hover',
      look: { maxYaw: 0.9, maxPitch: 0.35, halfLife: 0.16 },
    });
  } else {
    const hx = kind === 'colossus' ? 0.42 : 0.38;
    f.L = piv(-hx, 1.3, 0, b);
    f.R = piv(hx, 1.3, 0, b);
    f.L.rotation.order = f.R.rotation.order = 'ZXY';
    add(G.thigh, f.L);
    add(G.thigh, f.R);
    f.LL = piv(0, -0.62, 0, f.L);
    f.RR = piv(0, -0.62, 0, f.R);
    f.LF = piv(0, -0.52, 0, f.LL);
    f.RF = piv(0, -0.52, 0, f.RR);
    for (const [o, q] of [
      [f.LL, G.shin],
      [f.RR, G.shin],
      [f.LF, G.foot],
      [f.RF, G.foot],
    ])
      add(q, o);
    f.torso = piv(0, 1.3, 0, b);
    add(G.torso, f.torso);
    if (kind === 'colossus') {
      f.head = piv(0, 1.42, 0.1, f.torso);
      arms(0.98, 1.08, 0, 0.8, f.torso);
    } else {
      f.head = piv(0, 1.1, 0.6, f.torso);
      arms(0.9, 1.02, 0.1, 0.8, f.torso);
      f.tree = piv(0, 1.2, -0.45, f.torso);
      f.treeM = add(G.tree, f.tree);
    }
    add(G.head, f.head);
    f.rig = new Rig({
      legs: [
        [-hx, 0],
        [hx, 0],
      ],
      pattern: 'biped',
      lift: 0.2,
      reach: 0.5,
      speedLean: 0.02,
      cadence: (v) => Math.min(2.2, 0.7 + 0.32 * v),
      duty: (r) => 0.64 - 0.2 * r,
      crouch: 0.03,
      look: { maxYaw: 0.8, maxPitch: 0.3, halfLife: 0.2 },
    });
  }
  scene.add(g);
  return f;
}

export { ruinProps };
