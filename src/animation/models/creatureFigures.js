// The Big Slime of the Mire and the Gallows wraith, and the smooth re-cut of the knight, witch and wraith bodies.
import { THREE, toon, ink, mesh, scene, RB, rnd, TAU, rim } from '../../core/core.js';
import { skin } from '../../surface/skin.js';
import { hw, l, s, H, face, k, c, lock, arm, HI } from './kit.js';
import { DEF, STANCE, JOINTED, figure } from './figure.js';

/* ───────── the big slime of the Mire, and the Gallows wraith (appended builders) ───────── */
const SLG = {};
function slimeGeo() {
  if (SLG.shell) return SLG;
  const pf = [
    [0, -1.05],
    [0.78, -1.04],
    [1.1, -0.82],
    [1.2, -0.38],
    [1.1, 0.2],
    [0.84, 0.74],
    [0.52, 1.08],
    [0.22, 1.24],
    [0, 1.27],
  ];
  SLG.shell = hw([
    [l(pf, 28), '#58d878'],
    [s(0.36, 12, 10), '#6ee890', [0.12, 1.12, 0.05]],
    [s(0.24, 10, 8), '#6ee890', [-0.4, 0.9, 0.3]],
    [s(0.2, 10, 8), '#58d878', [0.55, 0.5, -0.2]],
  ]);
  SLG.core = hw([
    [s(0.42, 16, 12), '#f2ff8a', [0, 0.05, 0]],
    [s(0.2, 10, 8), '#ffffff', [0.12, 0.15, 0.2]],
    [s(0.13, 8, 6), '#c8ffb0', [0.55, -0.3, 0.2]],
    [s(0.1, 8, 6), '#c8ffb0', [-0.5, -0.45, -0.1]],
    [s(0.09, 8, 6), '#c8ffb0', [0.3, 0.45, -0.5]],
    [s(0.21, 10, 8), '#e8e2cc', [-0.42, -0.1, -0.4], [0, 0.4, 0], [1, 1.05, 0.9]],
    [RB(0.2, 0.1, 0.16, 0.03), '#d8d2bc', [-0.42, -0.28, -0.34]],
  ]);
  SLG.eyes = hw([
    ...[-1, 1].map((d) => [
      s(0.2, 12, 10),
      '#102a1a',
      [d * 0.38, 0.4, 0.8],
      [0, 0, 0],
      [1, 1.25, 0.7],
    ]),
    ...[-1, 1].map((d) => [s(0.07, 8, 6), '#ffffff', [d * 0.38 + 0.06, 0.52, 0.93]]),
    [
      new THREE.TorusGeometry(0.26, 0.035, 5, 12, Math.PI),
      '#102a1a',
      [0, 0.12, 0.9],
      [0, 0, Math.PI],
    ],
  ]);
  return SLG;
}
// A translucent toon blob: one see-through shell, with an opaque glowing core (and the knight it ate) and a face inside. Squash and wobble are driven from enemies.js
export function slimeFigure(scale = 1) {
  const S = slimeGeo(),
    g = new THREE.Group(),
    b = new THREE.Group(),
    m = rim(
      toon(0xffffff, { vertexColors: true, transparent: true, opacity: 0.64, depthWrite: false }),
    ),
    wm = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    sh = mesh(S.shell, m, 0, 0, 0, b),
    core = mesh(S.core, wm, 0, 0, 0, b),
    eyes = mesh(S.eyes, wm, 0, 0, 0, b);
  for (const o of [core, eyes]) o.add(new THREE.Mesh(o.geometry, ink));
  sh.renderOrder = 1;
  b.position.y = 1.05;
  g.add(b);
  g.scale.setScalar(scale);
  scene.add(g);
  return {
    g,
    b,
    torso: b,
    head: b,
    m,
    wm,
    parts: [sh, core, eyes],
    core,
    eyes,
    sh,
    s: scale,
    fl: 0,
    t: rnd(9),
    walk: rnd(9),
    sp: {},
    vx: 0,
    vz: 0,
    cape: null,
    quad: false,
    wing: false,
    fm: { visible: false },
  };
}
const WRB = '#1f2a3b',
  WRC = '#33475e',
  WRT = '#5ff2dc';
// a flat crescent blade: the outer edge follows a circle of radius R from angle a0 to a1, the inner edge tapers to the tip
function crescent(R, a0, a1, w, th = 0.04) {
  const q = new THREE.Shape(),
    n = 14;
  for (let i = 0; i <= n; i++) {
    const a = a1 + ((a0 - a1) * i) / n;
    i ? q.lineTo(R * Math.cos(a), R * Math.sin(a)) : q.moveTo(R * Math.cos(a), R * Math.sin(a));
  }
  for (let i = n; i >= 0; i--) {
    const a = a1 + ((a0 - a1) * i) / n,
      r = R - w * (1 - i / n) ** 0.8 - 0.01;
    q.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  const g = new THREE.ExtrudeGeometry(q, {
    depth: th,
    bevelEnabled: true,
    bevelThickness: th * 0.5,
    bevelSize: th * 0.4,
    bevelSegments: 1,
  });
  g.translate(0, 0, -th / 2);
  g.rotateY(-H);
  return g;
}
DEF.wraith = {
  face: () =>
    face((g) => {
      g.fillStyle = '#04070c';
      g.beginPath();
      g.ellipse(128, 128, 74, 94, 0, 0, TAU);
      g.fill();
      for (const d of [-1, 1]) {
        const x = 128 + d * 34,
          y = 124,
          r = g.createRadialGradient(x, y, 2, x, y, 34);
        r.addColorStop(0, '#eafffb');
        r.addColorStop(0.35, '#5ff2dc');
        r.addColorStop(1, 'rgba(95,242,220,0)');
        g.fillStyle = r;
        g.beginPath();
        g.arc(x, y, 34, 0, TAU);
        g.fill();
        g.fillStyle = '#f4fffd';
        g.beginPath();
        g.ellipse(x, y, 8, 17, d * 0.35, 0, TAU);
        g.fill();
      }
      g.strokeStyle = '#5ff2dc';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(100, 200);
      for (let i = 1; i < 8; i++) g.lineTo(100 + i * 8, i % 2 ? 188 : 204);
      g.stroke();
    }),
  fs: [0.9, 1.3, 0.82],
  s: 1,
  cape: ['#141c28', '#5ff2dc'],
  bones: {
    torso: [
      [
        l(
          [
            [0, -1.3],
            [0.2, -1.29],
            [0.52, -1.05],
            [0.48, -0.62],
            [0.32, -0.2],
            [0.23, 0.1],
            [0.25, 0.4],
            [0.13, 0.62],
          ],
          9,
        ),
        WRB,
      ],
      [
        l(
          [
            [0.52, -1.05],
            [0.54, -1.0],
            [0.5, -0.95],
          ],
          9,
        ),
        WRT,
      ],
      [
        l(
          [
            [0.14, 0.7],
            [0.4, 0.52],
            [0.46, 0.34],
            [0.42, 0.36],
          ],
          10,
        ),
        WRC,
      ],
      ...[...Array(11)].map((_, i) => {
        const a = (i / 11) * TAU,
          n = 0.45 + (0.4 * ((i * 5) % 3)) / 2;
        return [
          k(0.1, n, 4),
          i % 2 ? WRB : WRC,
          [Math.sin(a) * 0.5, -1.12 - n / 2 + 0.1, Math.cos(a) * 0.5],
          [Math.PI + 0.12 * Math.cos(a), 0, -0.12 * Math.sin(a)],
        ];
      }),
      [s(0.07, 8, 6), WRT, [0, 0.36, 0.27]],
      [c(0.03, 0.03, 0.5, 6), WRT, [0, -0.15, 0.34], [0.1, 0, 0]],
    ],
    head: [
      [
        l(
          [
            [0, 0.72],
            [0.22, 0.62],
            [0.35, 0.36],
            [0.35, 0.06],
            [0.26, -0.1],
          ],
          8,
        ),
        WRB,
        [0, 0, -0.08],
      ],
      [lock(0.15, 0.8, 0.9), WRB, [0, 0.68, -0.18], [-2.2, 0, 0]],
      ...[-1, 1].map((d) => [lock(0.06, 0.5, 0.5), WRC, [d * 0.3, 0.5, -0.1], [0, 0, -d * 0.6]]),
      [
        l(
          [
            [0, 0.72],
            [0.22, 0.62],
          ],
          8,
        ),
        WRT,
        [0, 0.02, -0.06],
      ],
    ],
    A: arm(WRB, WRC, '#bfeee6', 0.95),
    B: arm(WRB, WRC, '#bfeee6', 0.95),
    L: [[c(0.01, 0.01, 0.01), WRB]],
    W: [
      [c(0.03, 0.036, 2.3, 8), '#3a3345', [0, 0.15, 0.5]],
      [s(0.07, 8, 6), WRT, [0, -0.95, 0.5]],
      [crescent(1.05, 0.3, H, 0.3), '#e4fbf7', [0, 1.3 - 1.05, 0.5]],
      [k(0.05, 0.3, 5), '#d9f7f2', [0, 1.45, 0.5]],
      [c(0.045, 0.045, 0.14, 8), WRT, [0, 1.28, 0.5]],
    ],
  },
};
STANCE.wraith = STANCE.witch;
JOINTED.add('wraith');
export function wraithFigure(scale = 1, ghost = 0) {
  const f = figure('wraith', scale);
  f.float = true;
  f.ghost = ghost;
  const M = f.fm.material;
  M.emissive.set(0xffffff);
  M.emissiveMap = M.map;
  M.needsUpdate = true;
  for (const m of [f.m, f.wm, f.cape.material]) {
    m.transparent = true;
    m.opacity = ghost ? 0.34 : 0.8;
  }
  return f;
}

// bosses fill the screen, so the knight, witch and wraith get the smooth re-cut (hi in kit.js)
for (const n of ['knight', 'witch', 'wraith'])
  for (const [b, l] of Object.entries(DEF[n].bones)) DEF[n].bones[b] = l.map(HI);
