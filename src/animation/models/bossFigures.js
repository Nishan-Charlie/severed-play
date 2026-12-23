// Act I bosses: Reactor Rex and the Golden Idol, plus boss props (crowns, crates, masks). Behaviour lives in enemies.js.
import { THREE, V, toon, ink, mesh, scene, piece, RB, rnd, TAU, rim } from '../../core/core.js';
import { Rig } from '../rig.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  GLD3,
  t,
  s,
  cp,
  H,
  gw,
  l,
  RXC,
  RXP,
  RXD,
  ringOf,
  hw,
  c,
  sau,
  lock,
  V2,
  GLD2,
  GLD,
  k,
  face,
} from './kit.js';
import { ruinProps } from './ruinFigures.js';

// baked CC0 boss parts (tools/bake_bosses.py, docs/CREDITS.md): non-indexed, vertex-coloured; null if the file is missing, and the builder falls back
const BJ = await fetch('assets/bosses.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
function baked(id, p, r, sc) {
  const d = BJ?.[id];
  if (!d) return null;
  try {
    const b = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer),
      u = b(d.p, Int16Array),
      nn = b(d.n, Int8Array),
      cc = b(d.c, Uint8Array),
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
  } catch (e) {
    console.warn('boss model', id, e);
    return null;
  }
}
// a theatre mask with a real face: a flattened sphere pushed out at the brows, nose, cheeks and chin and in at the eyes and mouth
// (smooth normals recomputed after the push), with dark eyes and a mouth set into the hollows. kind 0 grin, 1 gasp, 2 sulk.
function maskG(kind, col = GLD3, sx = 1) {
  const g = new THREE.SphereGeometry(1, 20, 14);
  g.deleteAttribute('uv');
  const p = g.attributes.position,
    E = (x, y, cx, cy, sx, sy, a) => a * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2)),
    by = (x) => (kind === 0 ? 0.42 : kind === 1 ? 0.5 : 0.32 + 0.4 * (0.38 - Math.abs(x))); // brows: raised, very raised, or knotted up in the middle
  const push = (x, y) => {
    let d =
      E(x, y, 0, -0.08, 0.11, 0.3, 0.42) +
      E(x, y, 0, -0.3, 0.12, 0.1, 0.16) +
      E(x, y, 0, -0.86, 0.24, 0.14, 0.14);
    for (const q of [-1, 1])
      d +=
        E(x, y, q * 0.38, by(x), 0.3, 0.11, 0.24) +
        E(x, y, q * 0.38, 0.08, 0.19, 0.15, -0.34) +
        E(x, y, q * 0.52, -0.32, 0.2, 0.18, 0.18);
    return (
      d +
      E(
        x,
        y,
        0,
        -0.58 + (kind === 0 ? (0.12 * x * x) / 0.09 : 0),
        kind === 1 ? 0.13 : 0.3,
        kind === 1 ? 0.13 : 0.09,
        -0.26,
      )
    );
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (z > 0) p.setZ(i, z + push(x, y) * z);
  }
  const m = mergeVertices(g);
  m.computeVertexNormals();
  const S = [0.2 * sx, 0.24, 0.084],
    at = (x, y) => {
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      return z + push(x, y) * z;
    },
    ink2 = '#2b2233',
    P = (x, y, dz = -0.012) => [x * S[0], y * S[1], at(x, y) * S[2] + dz];
  const eyes = [-1, 1].flatMap((q) => [
    kind === 0
      ? [t(0.05, 0.016, Math.PI), ink2, P(q * 0.38, 0.04, -0.002), [0, 0, 0]]
      : [
          s(0.05, 14, 10),
          ink2,
          P(q * 0.38, 0.08, -0.008),
          [0, 0, 0],
          kind === 1 ? [1, 1.2, 0.5] : [1.25, 0.6, 0.5],
        ],
    [
      cp(0.014, 0.07),
      ink2,
      P(q * 0.38, by(q * 0.38) + 0.04, -0.002),
      [0, 0, H + q * [-0.25, 0, 0.45][kind]],
    ],
  ]);
  const mouth =
    kind === 0
      ? [t(0.085, 0.02, Math.PI), ink2, P(0, -0.52, -0.004), [0, 0, Math.PI]]
      : kind === 1
        ? [t(0.04, 0.018), ink2, P(0, -0.6, -0.006)]
        : [t(0.07, 0.02, Math.PI), ink2, P(0, -0.68, -0.002)];
  return gw([[m, col, [0, 0, 0], [0, 0, 0], S], ...eyes, mouth]);
}
/* ───────── Act I bosses: Reactor Rex and the Golden Idol, plus their props (appended; behaviour lives in enemies.js) ───────── */
const RXG = {},
  IDG = {},
  PRG = {};
function rexGeo() {
  if (RXG.base) return RXG;
  const Y0 = 0.56,
    CR = [0, Math.PI, 0],
    CS = [1.15, 1.3, 1.3],
    DK = '#3a3550',
    SKN = '#f2c29a',
    HR = '#7aff6a';
  // the hover disc: a smooth lathe with a glowing rim, a pink trim ring, a thruster bell underneath and three round thruster pods
  const disc = [
    [
      l(
        [
          [0, 0.16],
          [0.42, 0.18],
          [0.86, 0.28],
          [1.04, 0.38],
          [1.07, 0.46],
          [0.98, 0.53],
          [0.6, 0.565],
          [0, 0.575],
        ],
        40,
      ),
      DK,
    ],
    [t(1.0, 0.05), RXC, [0, 0.5, 0], [H, 0, 0]],
    [t(0.8, 0.02), RXP, [0, 0.566, 0], [H, 0, 0]],
    [
      l(
        [
          [0, 0.02],
          [0.26, 0.05],
          [0.38, 0.12],
          [0.43, 0.17],
        ],
        24,
      ),
      RXD,
    ],
    ...ringOf(3, 0.62, 0.2, (a, x, y, z) => [s(0.13), RXC, [x, y, z], [0, 0, 0], [1, 0.7, 1]]),
    [s(0.06), '#ff3a3a', [0.72, 0.56, 0.6]],
  ];
  // the chair: Kenney's desk chair (CC0) gives the caster base (on the disc) and the seat (on the swivel), scaled up and recoloured; a tall, pillowy racing back stands behind it
  const kb = baked('rexbase', [0, Y0, 0], CR, CS),
    ks = baked('rexseat', [0, Y0, -0.18], CR, CS);
  RXG.base = kb
    ? mergeGeometries([hw(disc), kb])
    : hw([
        ...disc,
        [c(0.06, 0.06, 0.42), RXD, [0, 0.78, 0]],
        ...ringOf(5, 0.26, 0.62, (a, x, y, z) => [
          RB(0.08, 0.06, 0.44, 0.03),
          RXD,
          [x, y, z],
          [0, a, 0],
        ]),
        ...ringOf(5, 0.5, 0.6, (a, x, y, z) => [s(0.06), RXD, [x, y, z]]),
      ]);
  const back = [
    [RB(0.86, 1.04, 0.18, 0.09), RXD, [0, 1.78, -0.66], [-0.12, 0, 0]],
    ...[-1, 1].flatMap((d) => [
      [RB(0.16, 0.94, 0.06, 0.03), RXP, [d * 0.22, 1.78, -0.56], [-0.12, 0, 0]],
      [RB(0.16, 0.56, 0.26, 0.08), RXD, [d * 0.45, 1.62, -0.56], [-0.12, 0, d * 0.1]],
    ]),
    [s(0.2), RXP, [0, 2.24, -0.6], [-0.16, 0, 0], [1.4, 0.7, 0.55]],
    [s(0.05), RXC, [0, 2.24, -0.49], [0, 0, 0], [1, 1, 0.4]],
  ];
  RXG.chair = ks
    ? mergeGeometries([hw(back), ks])
    : hw([
        [RB(0.9, 0.2, 0.8, 0.09), RXD, [0, 0.94, 0]],
        ...back,
        ...[-1, 1].flatMap((d) => [
          [RB(0.14, 0.12, 0.62, 0.06), RXD, [d * 0.56, 1.2, 0]],
          [c(0.035, 0.035, 0.28, 8), RXD, [d * 0.56, 1.04, -0.02]],
        ]),
      ]);
  // a round, cartoony streamer: a bean-shaped hoodie (bunched hood, pocket, drawstrings, logo), plump legs in jeans, chunky round sneakers, sat down
  RXG.body = hw([
    [
      l(
        [
          [0, -0.08],
          [0.3, -0.06],
          [0.4, 0.08],
          [0.42, 0.26],
          [0.4, 0.42],
          [0.32, 0.56],
          [0.18, 0.64],
          [0, 0.66],
        ],
        40,
      ),
      RXP,
    ],
    [t(0.2, 0.09), '#e03a8a', [0, 0.6, -0.08], [H + 0.35, 0, 0]],
    [s(0.24), '#e03a8a', [0, 0.52, -0.3], [0, 0, 0], [1.15, 0.75, 0.6]],
    [RB(0.4, 0.17, 0.06, 0.05), '#e03a8a', [0, 0.15, 0.41]],
    [RB(0.2, 0.09, 0.03, 0.014), '#fff', [0, 0.34, 0.425]],
    ...[-1, 1].map((d) => [cp(0.014, 0.14), '#fff', [d * 0.07, 0.48, 0.37]]),
    ...[-1, 1].flatMap((d) => [
      [sau(0.14, 0.15, 0.46), DK, [d * 0.17, 0, 0.2], [H, 0, 0]],
      [sau(0.12, 0.13, 0.36), DK, [d * 0.17, -0.18, 0.44]],
      [s(0.17), '#ffffff', [d * 0.17, -0.42, 0.52], [0, 0, 0], [1, 0.6, 1.35]],
      [s(0.175), RXC, [d * 0.17, -0.47, 0.52], [0, 0, 0], [1.02, 0.25, 1.37]],
      [s(0.1), RXP, [d * 0.17, -0.4, 0.7], [0, 0, 0], [1, 0.6, 0.8]],
    ]),
  ]);
  // a big round head: huge eyes with two glints each, blushing cheeks, a wide grin, soft swept hair tufts, chunky round headset with a boom mic
  RXG.head = hw([
    [s(0.38), SKN, [0, 0.34, 0], [0, 0, 0], [1.05, 0.95, 1]],
    ...[-1, 1].flatMap((d) => [
      [s(0.09), SKN, [d * 0.38, 0.32, 0], [0, 0, 0], [0.5, 1, 0.8]],
      [s(0.1), '#ff9a9a', [d * 0.21, 0.22, 0.3], [0, 0, 0], [1, 0.6, 0.4]],
    ]),
    [s(0.4), HR, [0, 0.46, -0.05], [0, 0, 0], [1.05, 0.7, 1.02]],
    ...ringOf(5, 0.2, 0.62, (a, x, y, z) => [
      lock(0.13, 0.32, 0.45),
      HR,
      [x, y, z - 0.1],
      [Math.cos(a) * 0.6 - 0.5, 0, -Math.sin(a) * 0.6],
    ]),
    [s(0.16), HR, [0.1, 0.62, 0.24], [0, 0, -0.2], [1.6, 0.7, 1]],
    [lock(0.1, 0.28, 0.4), HR, [-0.12, 0.66, 0.2], [1.0, 0, 0.3]],
    ...[-1, 1].flatMap((d) => [
      [s(0.13), '#fffaf0', [d * 0.14, 0.36, 0.31], [0, 0, 0], [0.9, 1.15, 0.55]],
      [s(0.075), '#14101a', [d * 0.14, 0.35, 0.36], [0, 0, 0], [1, 1.1, 0.45]],
      [s(0.025), '#fff', [d * 0.14 + 0.03, 0.39, 0.392]],
      [s(0.012), '#fff', [d * 0.14 - 0.02, 0.32, 0.39]],
      [cp(0.022, 0.1), '#3d8a3a', [d * 0.15, 0.53, 0.3], [0, 0, H + d * 0.2]],
      [s(0.15), RXD, [d * 0.4, 0.32, 0], [0, 0, 0], [0.6, 1, 1]],
      [t(0.1, 0.025), RXC, [d * 0.47, 0.32, 0], [0, H, 0]],
    ]),
    [s(0.05), SKN, [0, 0.27, 0.37], [0, 0, 0], [1.1, 0.8, 0.8]],
    [t(0.09, 0.03, Math.PI), '#7a2f3a', [0, 0.17, 0.33], [0, 0, Math.PI]],
    [s(0.05), '#ff8a9a', [0, 0.13, 0.33], [0, 0, 0], [1, 0.5, 0.5]],
    [t(0.42, 0.04, Math.PI), RXD, [0, 0.36, 0]],
    [
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          V(0.4, 0.24, 0.08),
          V(0.36, 0.14, 0.22),
          V(0.24, 0.12, 0.33),
          V(0.14, 0.14, 0.37),
        ]),
        20,
        0.016,
        8,
      ),
      RXD,
    ],
    [s(0.045), RXP, [0.14, 0.14, 0.375]],
  ]);
  // plump arms: upper arm on the shoulder pivot, forearm and a mitten hand on the elbow pivot
  RXG.arm = hw([
    [s(0.13), RXP, [0, 0, 0]],
    [sau(0.11, 0.12, 0.4), RXP, [0, -0.17, 0]],
    [s(0.105), RXP, [0, -0.36, 0]],
  ]);
  RXG.fore = hw([
    [sau(0.1, 0.11, 0.34), RXP, [0, 0, 0.15], [H, 0, 0]],
    [t(0.1, 0.035), '#e03a8a', [0, 0, 0.28]],
    [s(0.11), SKN, [0, 0, 0.38], [0, 0, 0], [1, 0.85, 1.1]],
    [s(0.05), SKN, [0, 0.07, 0.34]],
  ]);
  // ring light on its own pivot at the foot of its pole, so it can sway; one link of the headset cable
  RXG.rig = hw([
    [c(0.035, 0.035, 3.1), RXD, [0, 1.5, 0]],
    [c(0.07, 0.08, 0.1), RXD, [0, 0.06, 0]],
    [t(0.6, 0.06), '#fff6e0', [0, 1.45, 0.22]],
    [t(0.66, 0.025), RXD, [0, 1.45, 0.2]],
    [c(0.03, 0.03, 0.24), RXD, [0, 1.45, 0.1], [H, 0, 0]],
  ]);
  RXG.cable = hw([[cp(0.016, 0.12), RXD, [0, -0.075, 0]]]);
  RXG.frame = hw([
    [RB(2.5, 1.46, 0.1, 0.05), RXD, [0, 0, -0.06]],
    [RB(0.5, 0.16, 0.08, 0.04), RXP, [0, -0.82, -0.02]],
  ]);
  RXG.screen = new THREE.BoxGeometry(2.3, 1.3, 0.04);
  return RXG;
}
// Reactor Rex: a reaction streamer in a gaming chair on a hover-platform, ring light behind his head, a huge face-cam screen behind that. f.say(text,colour,sub) redraws the screen.
export function rexFigure(scale = 1) {
  const R = rexGeo(),
    g = new THREE.Group(),
    b = new THREE.Group(),
    m = rim(toon(0xffffff, { vertexColors: true })),
    wm = rim(toon(0xffffff, { vertexColors: true })),
    parts = [];
  g.add(b);
  g.scale.setScalar(scale);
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
  add(R.base, b, wm);
  const chair = piv(0, 0, 0, b);
  add(R.chair, chair, wm);
  const torso = piv(0, 1.05, 0, chair);
  add(R.body, torso);
  const head = piv(0, 0.6, 0.02, torso);
  add(R.head, head);
  const A = piv(-0.44, 0.42, 0, torso),
    B = piv(0.44, 0.42, 0, torso);
  add(R.arm, A);
  add(R.arm, B);
  const AA = piv(0, -0.36, 0, A),
    BB = piv(0, -0.36, 0, B);
  add(R.fore, AA);
  add(R.fore, BB);
  const RL = piv(0, 0.55, -0.98, b);
  add(R.rig, RL, wm);
  const cab = [];
  for (let i = 0; i < 6; i++)
    add(R.cable, (cab[i] = i ? piv(0, -0.15, 0, cab[i - 1]) : piv(-0.4, 0.2, 0.03, head))); // cable hangs from the left ear cup
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 288;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const scr = piv(0, 3.65, -1.05, b);
  add(R.frame, scr, wm);
  const sc = mesh(
    R.screen,
    toon(0xffffff, { map: tex, transparent: true, alphaTest: 0.35 }),
    0,
    0,
    0,
    scr,
  );
  parts.push(sc);
  const say = (txt, col = '#ffffff', sub = 'LIVE  1.2M watching') => {
    if (say.k === txt + sub) return;
    say.k = txt + sub;
    const x = cv.getContext('2d');
    x.fillStyle = '#14101a';
    x.fillRect(0, 0, 512, 288);
    x.fillStyle = '#2a2140';
    for (let i = 0; i < 6; i++) x.fillRect(18, 150 + i * 20, 110 + ((i * 53) % 90), 8);
    x.fillStyle = '#ff3a3a';
    x.beginPath();
    x.arc(36, 34, 13, 0, TAU);
    x.fill();
    x.font = 'bold 26px Arial,sans-serif';
    x.textAlign = 'left';
    x.fillStyle = '#ffffff';
    x.fillText(sub, 58, 44);
    x.textAlign = 'center';
    let fs = 112;
    x.font = `900 ${fs}px Impact,"Arial Black",sans-serif`;
    while (x.measureText(txt).width > 470 && fs > 40) {
      fs -= 6;
      x.font = `900 ${fs}px Impact,"Arial Black",sans-serif`;
    }
    x.lineWidth = 10;
    x.strokeStyle = '#000';
    x.strokeText(txt, 256, 180);
    x.fillStyle = col;
    x.fillText(txt, 256, 180);
    x.strokeStyle = col;
    x.lineWidth = 8;
    x.strokeRect(6, 6, 500, 276);
    tex.needsUpdate = true;
  };
  say('REACT', RXP);
  scene.add(g);
  return {
    g,
    b,
    torso,
    head,
    A,
    B,
    AA,
    BB,
    RL,
    cab,
    chair,
    scr,
    say,
    m,
    wm,
    parts,
    s: scale,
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
    rig: new Rig({
      legs: [],
      mode: 'hover',
      look: { maxYaw: 0.9, maxPitch: 0.35, halfLife: 0.14 },
    }),
  };
} // no feet: the rig gives breathing, idle glances and hit reactions (react() in combat kicks it)
// the Idol's belly profile: masks sit on it, so idolFigure reads its radius at a height from here
const IDP = [
    [0, -0.08],
    [0.46, -0.05],
    [0.66, 0.2],
    [0.74, 0.55],
    [0.78, 0.9],
    [0.72, 1.15],
    [0.55, 1.32],
    [0.28, 1.42],
    [0, 1.44],
  ],
  idR = (y) => {
    for (let i = 1; i < IDP.length; i++)
      if (y <= IDP[i][1]) {
        const [a, b] = [IDP[i - 1], IDP[i]];
        return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
      }
    return 0;
  };
function idolGeo() {
  if (IDG.torso) return IDG;
  const DG = '#8a5a1a',
    HD = '#ffc23a',
    DK = '#14101a',
    LN = '#2a5a8a',
    lame = (r, y0, y1, a) => {
      const m = (y0 + y1) / 2,
        g = new THREE.LatheGeometry(
          [
            [r + 0.03, y0],
            [r + 0.01, m],
            [r - 0.03, y1],
            [r - 0.06, y1],
            [r - 0.02, m],
            [r, y0],
            [r + 0.03, y0],
          ].map((q) => new V2(...q)),
          24,
          a - 0.45,
          0.9,
        );
      g.userData.hi = 1;
      return g;
    }, // a curved plate .03 thick, flaring out at the bottom, .9 rad wide around angle a
    nub = () => {
      const g = new THREE.LatheGeometry(
        [
          [0, 0],
          [0.075, 0.05],
          [0.065, 0.13],
          [0.03, 0.21],
          [0, 0.25],
        ].map((q) => new V2(...q)),
        14,
      );
      g.userData.hi = 1;
      return g;
    }; // a soft, rounded crown point
  // a smooth, rounded gilded colossus. Stubby plump legs in three pieces so the feet can plant: hip to knee .62, knee to ankle .52, ankle .16 above the sole
  IDG.thigh = gw([
    [s(0.28), GLD2, [0, -0.02, 0]],
    [sau(0.25, 0.3, 0.66), GLD, [0, -0.3, 0]],
    ...[
      [-0.16, 0.3],
      [-0.42, 0.28],
    ].map(([y, r]) => [
      l(
        [
          [r - 0.01, y - 0.06],
          [r + 0.035, y],
          [r - 0.01, y + 0.06],
        ],
        32,
      ),
      GLD3,
    ]),
  ]);
  IDG.shin = gw([
    [s(0.23), GLD2, [0, 0, 0]],
    [s(0.19), GLD3, [0, 0, 0.13], [0, 0, 0], [1, 1, 0.7]],
    [sau(0.28, 0.24, 0.52), GLD, [0, -0.26, 0]],
    [s(0.22), GLD3, [0, -0.24, 0.12], [0, 0, 0], [0.95, 1.5, 0.55]],
    [t(0.25, 0.05), DG, [0, -0.47, 0], [H, 0, 0]],
  ]);
  IDG.foot = gw([
    [s(0.18), GLD3, [0, 0.06, 0]],
    [s(0.3), GLD2, [0, -0.01, 0.1], [0, 0, 0], [1, 0.5, 1.25]],
    [s(0.24), GLD3, [0, 0.08, 0.18], [0, 0, 0], [1, 0.4, 1]],
    ...[-1, 0, 1].map((i) => [s(0.09), GLD3, [i * 0.14, -0.08, 0.44]]),
  ]);
  // a plump egg of a body with a gorget, a camera lens for a heart, two layers of soft skirt plates front and back, and round two-tier pauldrons
  IDG.torso = gw([
    [l(IDP, 40), GLD],
    [t(0.52, 0.08), DG, [0, 0.04, 0], [H, 0, 0]],
    [t(0.48, 0.09), GLD3, [0, 1.34, 0], [H, 0, 0]],
    ...[0, Math.PI].flatMap((a) => [
      [lame(0.57, -0.2, -0.03, a), GLD3],
      [lame(0.61, -0.34, -0.16, a), GLD2],
    ]),
    [c(0.24, 0.24, 0.12), DK, [0, 0.86, 0.74], [H, 0, 0]],
    [c(0.15, 0.15, 0.14), LN, [0, 0.86, 0.76], [H, 0, 0]],
    [t(0.245, 0.04), GLD3, [0, 0.86, 0.8]],
    [s(0.045), '#eaf6ff', [0.06, 0.91, 0.85]],
    ...[-1, 1].flatMap((d) => [
      [s(0.42), GLD3, [d * 0.86, 1.18, 0], [0, 0, 0], [1, 0.7, 1]],
      [s(0.34), GLD2, [d * 0.96, 1.02, 0], [0, 0, 0], [1, 0.55, 1.02]],
      [s(0.1), GLD3, [d * 0.9, 1.46, 0]],
      [s(0.05), '#ff4a4a', [d * 0.86, 1.4, 0.2]],
    ]),
  ]);
  // a big round head: wide lens eyes with gold rims, a soft muzzle with a speaker grille, a crown of rounded points and gems
  IDG.head = gw([
    [s(0.46), HD, [0, 0.4, 0]],
    [s(0.32), '#d99a1e', [0, 0.16, 0.16], [0, 0, 0], [1.15, 0.68, 0.95]],
    ...[-1, 1].flatMap((d) => [
      [c(0.14, 0.14, 0.14), DK, [d * 0.18, 0.44, 0.4], [H, 0, 0]],
      [c(0.1, 0.1, 0.16), LN, [d * 0.18, 0.44, 0.41], [H, 0, 0]],
      [t(0.14, 0.028), GLD3, [d * 0.18, 0.44, 0.48]],
      [s(0.03), '#eaf6ff', [d * 0.18 + 0.04, 0.48, 0.5]],
    ]),
    [RB(0.3, 0.06, 0.06, 0.03), DK, [0, 0.14, 0.46]],
    [
      l(
        [
          [0.34, 0.7],
          [0.39, 0.74],
          [0.39, 0.84],
          [0.36, 0.87],
        ],
        40,
      ),
      GLD3,
    ],
    ...ringOf(7, 0.37, 0.85, (a, x, y, z) => [
      nub(),
      GLD3,
      [x, y, z],
      [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3],
    ]),
    ...ringOf(7, 0.392, 0.79, (a, x, y, z, i) => [
      s(0.04),
      i % 2 ? '#ff4a4a' : '#4a8aff',
      [x, y, z],
    ]),
  ]);
  // chunky arms: upper arm (shoulder pivot) and forearm with a big round mitt of a fist (elbow pivot, .76 down)
  IDG.arm = gw([
    [s(0.27), GLD2, [0, 0, 0]],
    [sau(0.24, 0.26, 0.74), GLD, [0, -0.38, 0]],
    [t(0.255, 0.045), GLD3, [0, -0.24, 0], [H, 0, 0]],
    [s(0.22), GLD2, [0, -0.76, 0]],
  ]);
  IDG.fore = gw([
    [s(0.17), GLD3, [0, 0, -0.14], [0, 0, 0], [1, 1, 0.6]],
    [sau(0.27, 0.22, 0.6), GLD, [0, -0.32, 0]],
    [t(0.27, 0.05), DG, [0, -0.56, 0], [H, 0, 0]],
    [s(0.34), HD, [0, -0.84, 0]],
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => [s(0.085), GLD3, [i * 0.11, -1.02, 0.22]]),
    [s(0.11), HD, [0, -0.76, 0.28]],
  ]);
  const cols = [
      '#ff4a4a',
      '#4a8aff',
      '#ffe94a',
      '#4fe0b0',
      '#ff5ec4',
      '#ff8a2a',
      '#c9a6ff',
      '#ffffff',
    ],
    hy = (i) => 0.06 * Math.sin(i * 2.3),
    card = (w, h, d, r) => {
      const g = new RoundedBoxGeometry(w, h, d, 1, r);
      g.userData.hi = 1;
      return g;
    };
  IDG.halo = gw([
    ...ringOf(8, 0.95, 0, (a, x, y, z, i) => [
      card(0.36, 0.22, 0.03, 0.014),
      cols[i],
      [x, y + hy(i), z],
      [0, a, 0],
    ]),
    ...ringOf(8, 0.94, 0, (a, x, y, z, i) => [
      card(0.4, 0.26, 0.02, 0.009),
      RXD,
      [x, y + hy(i), z],
      [0, a, 0],
    ]),
    ...ringOf(8, 0.967, 0, (a, x, y, z, i) => [
      k(0.05, 0.08, 3),
      '#ffffff',
      [x, y + hy(i), z],
      [0, a, -H],
    ]),
    [t(0.95, 0.014), GLD3, [0, 0, 0], [H, 0, 0]],
  ]);
  IDG.rmask = gw([
    [s(0.4), '#f2c29a', [0, 0, 0], [0, 0, 0], [1, 1.05, 0.45]],
    [s(0.42), '#7aff6a', [0, 0.2, -0.04], [0, 0, 0], [1.04, 0.55, 0.5]],
    ...ringOf(5, 0.24, 0.3, (a, x, y, z) => [
      lock(0.12, 0.3, 0.4),
      '#7aff6a',
      [x, y, z - 0.08],
      [Math.cos(a) * 0.6 - 0.4, 0, -Math.sin(a) * 0.6],
    ]),
    ...[-1, 1].flatMap((d) => [
      [s(0.13), '#fffaf0', [d * 0.14, 0, 0.15], [0, 0, 0], [0.9, 1.15, 0.45]],
      [s(0.07), '#14101a', [d * 0.14, -0.01, 0.19], [0, 0, 0], [1, 1.1, 0.45]],
      [s(0.02), '#fff', [d * 0.14 + 0.03, 0.03, 0.215]],
      [s(0.08), '#ff9a9a', [d * 0.22, -0.12, 0.15], [0, 0, 0], [1, 0.6, 0.4]],
    ]),
    [t(0.09, 0.03, Math.PI), '#7a2f3a', [0, -0.17, 0.16], [0, 0, Math.PI]],
    [t(0.43, 0.04, Math.PI), RXD, [0, 0.04, -0.04]],
  ]);
  return IDG;
}
function propGeo() {
  if (PRG.crate) return PRG;
  PRG.crate = hw([
    [RB(0.9, 0.8, 0.9, 0.06), '#ff5ec4', [0, 0, 0]],
    [RB(0.94, 0.82, 0.18, 0.02), '#ffd76a', [0, 0, 0]],
    [RB(0.18, 0.82, 0.94, 0.02), '#ffd76a', [0, 0, 0]],
    [t(0.16, 0.05), '#ffd76a', [-0.12, 0.48, 0], [0, 0, 0.6]],
    [t(0.16, 0.05), '#ffd76a', [0.12, 0.48, 0], [0, 0, -0.6]],
  ]);
  PRG.card = hw([
    [RB(0.62, 0.4, 0.04, 0.02), '#ffd76a', [0, 0, 0]],
    [RB(0.54, 0.32, 0.05, 0.01), '#ff4a4a', [0, 0, 0]],
    [s(0.08, 8, 6), '#ffe0c0', [-0.1, 0.0, 0.03], [0, 0, 0], [1, 1, 0.3]],
    [k(0.07, 0.12, 3), '#ffffff', [0.13, 0, 0.03], [0, 0, -H]],
  ]);
  PRG.emote = [
    hw([
      [s(0.26, 12, 10), '#ffd34a', [0, 0, 0]],
      ...[-1, 1].map((d) => [s(0.045, 6, 5), RXD, [d * 0.09, 0.07, 0.23]]),
      [t(0.1, 0.025, Math.PI), RXD, [0, -0.03, 0.22], [0, 0, Math.PI]],
    ]),
    hw([
      [s(0.16, 10, 8), '#ff5ec4', [-0.1, 0.06, 0]],
      [s(0.16, 10, 8), '#ff5ec4', [0.1, 0.06, 0]],
      [k(0.24, 0.3, 10), '#ff5ec4', [0, -0.14, 0], [Math.PI, 0, 0]],
    ]),
    hw([
      [s(0.26, 12, 10), RXC, [0, 0, 0]],
      ...[-1, 1].map((d) => [RB(0.1, 0.03, 0.03, 0.01), RXD, [d * 0.09, 0.07, 0.24]]),
      [s(0.07, 8, 6), RXD, [0, -0.08, 0.22]],
    ]),
  ];
  PRG.mask = [0, 1, 2].map((i) => maskG(i));
  ruinProps(PRG);
  return PRG;
}
const prM = toon(0xffffff, { vertexColors: true });
// a shared-geometry prop with outline: crate, card, emote (0..2) or mask (0..2). Remove it with removeFromParent, never dispose.
export function prop(k, i = 0, p = scene) {
  const P = propGeo(),
    q = Array.isArray(P[k]) ? P[k][i % P[k].length] : P[k],
    o = mesh(q, prM, 0, 0, 0, p);
  o.add(new THREE.Mesh(q, ink));
  return o;
}
// The Golden Idol: about 6.9 m of gold plated with masks, camera lenses for eyes, a halo of thumbnails. f.masks fall off in the last phase, f.rmask is Reactor Rex's face it wears in the second.
export function idolFigure(scale = 1) {
  const I = idolGeo(),
    S = 2 * scale,
    g = new THREE.Group(),
    b = new THREE.Group(),
    m = rim(toon(0xffffff, { vertexColors: true })),
    wm = rim(toon(0xffffff, { vertexColors: true })),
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
  const L = piv(-0.36, 1.3, 0, b),
    R = piv(0.36, 1.3, 0, b);
  L.rotation.order = R.rotation.order = 'ZXY';
  add(I.thigh, L);
  add(I.thigh, R);
  const LL = piv(0, -0.62, 0, L),
    RR = piv(0, -0.62, 0, R),
    LF = piv(0, -0.52, 0, LL),
    RF = piv(0, -0.52, 0, RR);
  for (const [o, q] of [
    [LL, I.shin],
    [RR, I.shin],
    [LF, I.foot],
    [RF, I.foot],
  ])
    add(q, o);
  const torso = piv(0, 1.3, 0, b);
  add(I.torso, torso);
  const head = piv(0, 1.42, 0, torso);
  add(I.head, head);
  const A = piv(-0.92, 1.1, 0, torso),
    B = piv(0.92, 1.1, 0, torso);
  add(I.arm, A);
  add(I.arm, B);
  const AA = piv(0, -0.76, 0, A),
    BB = piv(0, -0.76, 0, B);
  add(I.fore, AA);
  add(I.fore, BB);
  const halo = piv(0, 1.25, -0.05, head);
  add(I.halo, halo, wm);
  const rmask = add(I.rmask, head, wm);
  rmask.position.set(0, 0.42, 0.4);
  rmask.visible = false;
  const masks = [
    [-0.55, 0.45],
    [0.55, 0.45],
    [0, 0.24],
    [-0.62, 1],
    [0.62, 1],
    [-1.2, 1.02],
    [1.2, 1.02],
    [Math.PI - 0.5, 0.7],
    [Math.PI + 0.5, 0.7],
    [Math.PI, 1.05],
  ].map(([a, y], i) => {
    const o = prop('mask', i, torso),
      r = idR(y) + 0.03,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    o.position.set(x, y, z);
    o.rotation.set(rnd(-0.2, 0.2), Math.atan2(x, z), rnd(-0.3, 0.3));
    o.scale.setScalar(rnd(0.9, 1.15));
    o.r0 = [o.rotation.x, o.rotation.z];
    o.jx = { x: 0, v: 0 };
    o.jz = { x: 0, v: 0 };
    return o;
  }); // r0: rest tilt; jx/jz: jiggle springs (enemies.js)
  scene.add(g);
  return {
    g,
    b,
    torso,
    head,
    A,
    B,
    AA,
    BB,
    L,
    R,
    LL,
    RR,
    LF,
    RF,
    halo,
    rmask,
    masks,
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
    rig: new Rig({
      legs: [
        [-0.36, 0],
        [0.36, 0],
      ],
      pattern: 'biped',
      lift: 0.2,
      reach: 0.5,
      speedLean: 0.02,
      cadence: (v) => Math.min(2.2, 0.7 + 0.32 * v),
      duty: (r) => 0.64 - 0.2 * r,
      crouch: 0.03,
      look: { maxYaw: 0.8, maxPitch: 0.3, halfLife: 0.2 },
    }),
  };
}
// the face from every thumbnail: a gold mask with a canvas face (original, cartoony: wide grin, raised brows). Returns a group; dispose its face material when done.
export function thumbFace() {
  const g = new THREE.Group(),
    sh = mesh(
      gw([
        [s(1, 22, 16), '#ffd35a', [0, 0, 0], [0, 0, 0], [1, 1.2, 0.35]],
        [t(1, 0.06), GLD2, [0, 0, 0.05], [0, 0, 0], [1, 1.2, 1]],
      ]),
      prM,
      0,
      0,
      0,
      g,
    );
  sh.add(new THREE.Mesh(sh.geometry, ink));
  const tx = face((x) => {
    x.lineWidth = 12;
    x.strokeStyle = '#2b2233';
    x.fillStyle = '#2b2233';
    for (const d of [-1, 1]) {
      x.beginPath();
      x.moveTo(128 + d * 22, 70);
      x.quadraticCurveTo(128 + d * 52, 40, 128 + d * 84, 66);
      x.stroke();
      x.fillStyle = '#fffaf0';
      x.beginPath();
      x.ellipse(128 + d * 46, 104, 28, 32, 0, 0, TAU);
      x.fill();
      x.stroke();
      x.fillStyle = '#2b2233';
      x.beginPath();
      x.arc(128 + d * 42, 108, 11, 0, TAU);
      x.fill();
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(128 + d * 38, 102, 4, 0, TAU);
      x.fill();
    }
    x.fillStyle = '#7a2f3a';
    x.beginPath();
    x.moveTo(58, 150);
    x.quadraticCurveTo(128, 250, 198, 150);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#fffaf0';
    x.fillRect(66, 152, 124, 22);
    x.strokeRect(66, 152, 124, 22);
    x.fillStyle = '#ff8a9a';
    x.beginPath();
    x.ellipse(128, 206, 30, 12, 0, 0, TAU);
    x.fill();
    x.fillStyle = 'rgba(255,120,100,.45)';
    x.beginPath();
    x.arc(52, 150, 16, 0, TAU);
    x.arc(204, 150, 16, 0, TAU);
    x.fill();
  });
  const fm = toon(0xffffff, { map: tx, transparent: true, alphaTest: 0.35 }),
    f = mesh(new THREE.PlaneGeometry(1.7, 1.7), fm, 0, 0.05, 0.37, g);
  g.fm = fm;
  scene.add(g);
  return g;
}
// the crown an elite of the Ruins wears on its head (shared geometry; remove with removeFromParent)
export const crownOn = (head, y = 0.62, k = 1.25) => {
  const c = prop('crown', 0, head);
  c.position.set(0, y, 0);
  c.scale.setScalar(k);
  return c;
};
