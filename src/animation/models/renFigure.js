// Ren's body: his own skeleton (RSK), lathed anatomy, the shaped head and its painted face. HERO.ren in heroFigures.js uses it.
import { THREE, piece, RB, TAU } from '../../core/core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WEAPON } from './gear.js';
import { H, s, k, ori, c, lock, seg, face } from './kit.js';

/* ── Ren, rebuilt (2026-12): soft lathed anatomy on his own human skeleton (RSK), about 5.8 heads tall. Every piece is a smooth lathe or
   sphere; cloth detail (collar, weave, wraps, pleats) is painted into the vertex colours, so the whole hero is still one
   toon material per bone. The bones are cut already (no split()), and the hat is its own bone so its brim can sway.
   Built on first use: the helpers below run after the module has loaded. */
const RSK = {
  hip: 0.875, // pelvis pivot height: the legs are 0.38 thigh + 0.33 shin + 0.15 ankle to sole, 1.5 cm short of it
  drop: 0.55, // the pelvis sinks about half as far into each step, so the standing leg stays nearly straight
  hx: 0.095,
  KN: 0.38,
  AN: 0.33,
  AH: 0.15,
  SP: 0.2, // chest pivot above the pelvis
  EL: 0.27, // shoulder to elbow
  WR: 0.23, // elbow to wrist
  sx: 0.215, // shoulder joint, out at the side of the ribcage so the arms hang clear of it
  sy: 0.462, // the joint sits just under the top of the shoulder, so the deltoid caps it instead of rising above it
  head: 0.555, // the base of the neck, above the pelvis pivot
  gz: 0.08, // where a weapon's grip sits past the wrist
  neck: [0.56, -0.09], // the back of the neck (scarf), in the pelvis's space
  rag: {
    torso: [0.16, 0.06, 0, 0, 0, 'y', 2],
    chest: [0.17, 0.1, 0, 0.16, 0, 'y', 1.6],
    head: [0.15, 0.03, 0, 0.2, 0, 'y', 0.8],
    A: [0.06, 0.09, 0, 0, 0.14, 'z', 1],
    AA: [0.048, 0.1, 0, 0, 0.13, 'z', 1],
    L: [0.1, 0.15, 0, -0.2, 0, 'y', 1],
    LL: [0.07, 0.12, 0, -0.18, 0, 'y', 1],
  },
};
// the head is modelled at the old size (skull r 0.19 centred 0.2 up) and shrunk by RHS onto a centre RHC above the neck base
const RHS = 0.72,
  RHC = 0.2;
// a sphere becomes a head: narrower and longer below the cheekbones into a jaw and chin, the nape tucked in. Each point is
// scaled by a factor that depends only on its direction, so the face surface (a little further out) keeps the same shape
function renJaw(g) {
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      z = P.getZ(i),
      n = Math.hypot(x, y, z) || 1,
      u = Math.min(1, Math.max(0, (0.1 - y / n) / 1.05)),
      t = u * u * (3 - 2 * u);
    P.setXYZ(
      i,
      x * (1 - 0.34 * t) * 0.95,
      y * (y < 0 ? 1 + 0.12 * t : 1),
      z * (z > 0 ? 1 - 0.06 * t : 1 - 0.32 * t),
    );
  }
  g.computeVertexNormals();
  return g;
}
const renSkull = (r) =>
  renJaw(new THREE.SphereGeometry(r, 30, 22).scale(1, 1.05, 1.02)).translate(0, 0.2, 0);
// the face is painted on a patch of the same shaped head, 4% further out, placed exactly as the head is
const renFaceG = () => {
  const g = renJaw(
    new THREE.SphereGeometry(0.198, 26, 22, H - 0.95, 1.9, 0.86, 1.42).scale(1, 1.05, 1.02),
  );
  return g.scale(RHS, RHS, RHS).translate(0, RHC, 0);
};
const mixC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
// Catmull-Rom through the profile points (k samples per span), then a lathe: smooth all the way round and down

function rCurve(p, k = 3) {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t,
        f = (u, v, w, x) =>
          0.5 *
          (2 * v + (-u + w) * t + (2 * u - 5 * v + 4 * w - x) * t2 + (-u + 3 * v - 3 * w + x) * t3);
      o.push(new THREE.Vector2(Math.max(0, f(a[0], b[0], c[0], d[0])), f(a[1], b[1], c[1], d[1])));
    }
  }
  o.push(new THREE.Vector2(...p.at(-1)));
  return o;
}

const rL = (p, n = 16, k = 3) =>
  new THREE.LatheGeometry(rCurve(p[0][1] > p.at(-1)[1] ? [...p].reverse() : p, k), n); // listed bottom to top, so the faces point out
// a piece whose vertex colours are painted by position (bone space) and normal: fn returns a colour or nothing

function rP(q, fn) {
  const g = piece(q);
  if (!fn) return g;
  const P = g.attributes.position,
    N = g.attributes.normal,
    C = g.attributes.color,
    c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const h = fn(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i));
    if (h) {
      c.set(h);
      C.setXYZ(i, c.r, c.g, c.b);
    }
  }
  return g;
}

const rW = (l) => mergeGeometries(l.map((q) => (q.isBufferGeometry ? q : piece(q)))),
  fr = (x) => x - Math.floor(x);

const RC = {
  coatW: '#1c6765',
  skin: '#f3c7a4',
  hair: '#252030',
  coat: '#217371',
  coatD: '#185958',
  trim: '#f1e8d4',
  inner: '#2c2f4a',
  hak: '#30334f',
  hakD: '#24263d',
  red: '#c23a2c',
  gold: '#d8a640',
  wrap: '#e8dfca',
  wrapD: '#c9bea3',
  straw: '#dcad5e',
  strawD: '#c08c46',
  strawK: '#9a6a33',
  sole: '#b98a48',
  tabi: '#3a3550',
};

function renBones() {
  const C = RC,
    TAU_ = TAU;
  // pelvis: hakama hips, obi with a gold cord and a knot, scabbard on the left hip angled back
  const torso = [
    rP(
      [
        rL(
          [
            [0, -0.17],
            [0.1, -0.165],
            [0.148, -0.12],
            [0.158, -0.04],
            [0.15, 0.05],
            [0.138, 0.12],
            [0.13, 0.2],
            [0, 0.205],
          ],
          18,
        ),
        C.hak,
        [0, 0, 0],
        [0, 0, 0],
        [1.2, 1, 0.88],
      ],
      (x, y, z) =>
        z > 0.04 && y < 0.06 && fr(Math.atan2(x, z) * 3.2 + 0.5) < 0.07 ? C.hakD : null,
    ),
    [
      rL(
        [
          [0.14, 0.06],
          [0.147, 0.08],
          [0.147, 0.15],
          [0.14, 0.175],
        ],
        20,
        2,
      ),
      C.red,
      [0, 0, 0],
      [0, 0, 0],
      [1.21, 1, 0.9],
    ],
    [
      new THREE.TorusGeometry(0.149, 0.007, 4, 28),
      C.gold,
      [0, 0.118, 0],
      [H, 0, 0],
      [1.21, 0.9, 1],
    ],
    [s(0.036, 10, 8), C.red, [0.08, 0.12, 0.13], [0, 0.4, 0], [1.35, 1, 0.75]],
    [k(0.03, 0.075, 7), C.red, [0.12, 0.13, 0.115], [0, 0, -1.8], [1, 1, 0.55]],
    [k(0.03, 0.065, 7), C.red, [0.04, 0.13, 0.135], [0, 0, 1.8], [1, 1, 0.55]],
    ...(() => {
      const a = [-0.17, 0.1, 0.08],
        b = [-0.22, -0.08, -0.68],
        d = b.map((x, i) => x - a[i]),
        L_ = Math.hypot(...d),
        r = ori(d),
        m = (t) => a.map((x, i) => x + d[i] * t);
      return [
        [new THREE.CapsuleGeometry(0.026, L_, 3, 10), '#1f1c28', m(0.5), r, [1.1, 1, 0.8]],
        [c(0.034, 0.032, 0.035, 12), C.gold, m(0.01), r],
        [c(0.03, 0.028, 0.03, 12), C.gold, m(0.99), r],
        [new THREE.TorusGeometry(0.029, 0.006, 4, 12), '#2e8f8a', m(0.14), ori(d, [0, 0, 1])],
        [new THREE.TorusGeometry(0.029, 0.006, 4, 12), '#2e8f8a', m(0.2), ori(d, [0, 0, 1])],
      ];
    })(),
  ];
  // chest: a fitted wrapped jacket over a real ribcage and shoulder line (the neck slopes down into the shoulders),
  // the cream collar crossing into a dark undershirt, the round crest on the back, and the scarf
  const W_ = (y) => 0.06 * Math.max(0, (y - 0.02) / 0.33);
  // the ribcage lathe gets a shoulder line: its top is pushed out sideways (most at the joint's height, none at the neck
  // or the chest), so the neck slopes down into square shoulders and the deltoid on the arm caps the joint
  const shoulders = (g) => {
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i),
        u = Math.max(0, 1 - Math.abs(y - 0.278) / 0.075);
      P.setX(i, P.getX(i) * (1 + 0.24 * u * u * (3 - 2 * u)));
    }
    g.computeVertexNormals();
    return g;
  };
  const chest = [
    rP(
      [
        shoulders(
          rL(
            [
              [0.135, -0.12],
              [0.137, -0.04],
              [0.146, 0.05],
              [0.152, 0.13],
              [0.153, 0.2],
              [0.15, 0.26],
              [0.138, 0.305],
              [0.1, 0.34],
              [0.062, 0.355],
              [0, 0.36],
            ],
            40,
            6,
          ),
        ),
        C.coat,
        [0, 0, 0],
        [0, 0, 0],
        [1.15, 1, 0.78],
      ],
      (x, y, z) => {
        if (z > 0.03) {
          const sx = x + 0.012 * (0.3 - y),
            w = W_(y);
          if (y > 0.02 && Math.abs(sx) < w) return C.inner;
          if (y > -0.03 && Math.abs(sx) < w + 0.03) return C.trim;
        }
        if (z < -0.05) {
          const d = Math.hypot(x, y - 0.17);
          if (d < 0.016 || (d > 0.04 && d < 0.054)) return C.trim;
        }
        if (y < -0.08)
          return y > -0.1 && fr((Math.atan2(x, z) * 22) / TAU_) < 0.3 ? C.trim : C.coatD;
        if (Math.abs(z) < 0.012 && Math.abs(x) > 0.13) return C.coatD; // side seams
        if (fr(y * 46 + Math.atan2(x, z) * 0.6) < 0.14) return C.coatW; // the weave of the cloth
        return null;
      },
    ),
    // the scarf: one loose turn at the collar and a tighter one under the chin, knotted at the back
    [
      new THREE.TorusGeometry(0.075, 0.034, 9, 22),
      C.red,
      [0, 0.355, 0],
      [H + 0.18, 0, 0],
      [1.12, 1, 1],
    ],
    [
      new THREE.TorusGeometry(0.058, 0.03, 9, 22),
      C.red,
      [0, 0.395, 0.004],
      [H + 0.08, 0, 0],
      [1.08, 1, 1],
    ],
    [s(0.034, 10, 8), C.red, [-0.06, 0.37, -0.075], [0, 0, 0], [1, 0.8, 0.9]],
  ];
  // head: a neck, then the old head (skull, ears, hair) shrunk to 0.72 so he stands about 5.8 heads tall; the skull is
  // narrowed into a jaw and chin (renJaw), and its skin is shaded in the vertex colours (cheeks, jaw, brow)
  const skull = rP([renSkull(0.19), C.skin], (x, y, z, nx, ny, nz) => {
    const yy = (y - 0.2) / 0.19,
      cheek = Math.max(0, 1 - Math.hypot((Math.abs(x) - 0.095) / 0.05, (yy + 0.3) / 0.28)),
      under = Math.max(0, Math.min(1, (-ny - 0.25) * 1.6)),
      side = Math.max(0, Math.min(1, (Math.abs(nx) - 0.6) * 2.2)) * (yy < 0.2 ? 1 : 0),
      brow = Math.max(0, Math.min(1, (yy - 0.35) * 3)) * (nz > 0 ? 1 : 0);
    let col = mixC(C.skin, '#eaa48e', Math.min(1, cheek * (nz > 0.3 ? 1.3 : 0)));
    col = mixC(col, '#d49a80', Math.max(under, side * 0.55, brow * 0.35));
    return col;
  });
  const head0 = [
    skull,
    [k(0.017, 0.05, 8), C.skin, [0, 0.165, 0.186], [1.2, 0, 0], [1, 1, 0.8]], // the nose
    ...[-1, 1].map((d) => [
      s(0.04, 10, 8),
      C.skin,
      [d * 0.176, 0.185, -0.01],
      [0, d * 0.2, 0],
      [0.45, 1, 0.75],
    ]),
    [new THREE.SphereGeometry(0.206, 20, 8, 0, TAU_, 0, 1.28), C.hair, [0, 0.215, -0.012]],
    [
      new THREE.SphereGeometry(0.2, 16, 10, Math.PI, Math.PI, 1.1, 1.25),
      C.hair,
      [0, 0.205, -0.018],
    ],
    ...[
      [-0.12, 0.3, 0.15, 0.05, 0.1, -0.25],
      [-0.045, 0.31, 0.17, 0.055, 0.11, -0.05],
      [0.035, 0.31, 0.17, 0.05, 0.1, 0.12],
      [0.11, 0.3, 0.15, 0.048, 0.09, 0.3],
    ].map(([x, y, z, r, h, rz]) => [
      lock(r, h, 0.35),
      C.hair,
      [x, y - h * 0.4, z + 0.02],
      [2.78, 0, rz],
    ]),
    ...[-1, 1].map((d) => [
      lock(0.042, 0.2, 0.25),
      C.hair,
      [d * 0.158, 0.17, 0.07],
      [3.02, 0, -d * 0.1],
    ]),
    [new THREE.TorusGeometry(0.04, 0.014, 6, 12), C.red, [0, 0.3, -0.2], [0.6, 0, 0]],
    [lock(0.06, 0.4, 0.55), C.hair, [0, 0.2, -0.35], [-2.25, 0, 0]],
  ];
  const head = mergeGeometries([
    piece([c(0.042, 0.05, 0.17, 14), C.skin, [0, 0.07, -0.005]]),
    rW(head0).translate(0, -0.2, 0).scale(RHS, RHS, RHS).translate(0, RHC, 0),
  ]);
  // hat: a thick woven cone; weave rings and spokes are painted, the bound rim is dark, the underside shaded
  const hat = [
    rP(
      [
        rL(
          [
            [0, 0.175],
            [0.09, 0.135],
            [0.2, 0.075],
            [0.33, 0.018],
            [0.44, -0.028],
            [0.475, -0.042],
            [0.47, -0.056],
            [0.34, -0.0],
            [0.2, 0.042],
            [0.09, 0.075],
            [0, 0.085],
          ],
          32,
          3,
        ),
        C.straw,
      ],
      (x, y, z, nx, ny) => {
        const r = Math.hypot(x, z);
        if (r > 0.455) return C.strawK;
        if (ny < -0.2) return r < 0.2 ? C.strawK : C.strawD;
        if (fr((Math.atan2(x, z) * 16) / TAU_) < 0.07) return C.strawK;
        return Math.floor(r / 0.046) % 2 ? C.strawD : null;
      },
    ),
    [s(0.028, 10, 8), C.strawK, [0, 0.178, 0]],
  ];
  // arms, built along +z from the shoulder: a rounded deltoid that meets the shoulder slope, a fitted teal sleeve that
  // tapers to the elbow and flares a little at the cream cuff; then a real forearm (wide below the elbow, narrow at the
  // wrist) wrapped in cloth under an indigo bracer; then a hand with knuckles and a thumb
  const sleeve = rP(
    [
      rL(
        [
          [0.054, -0.01],
          [0.052, 0.07],
          [0.046, 0.17],
          [0.05, 0.24],
          [0.06, 0.285],
        ],
        18,
      ),
      C.coat,
      [0, 0, 0],
      [H, 0, 0],
    ],
    (x, y, z) => (z > 0.25 ? C.trim : fr(z * 40 + Math.atan2(x, y) * 0.5) < 0.12 ? C.coatW : null),
  );
  const A = [
    [s(0.055, 18, 14), C.coat, [0.004, -0.004, 0.016], [0, 0, 0], [0.96, 0.8, 1.12]],
    sleeve,
  ];
  const fore = [
    [s(0.044, 14, 10), C.wrap],
    rP(
      [
        rL(
          [
            [0.044, -0.01],
            [0.047, 0.05],
            [0.043, 0.12],
            [0.036, 0.19],
            [0.031, 0.235],
          ],
          16,
        ),
        C.wrap,
        [0, 0, 0],
        [H, 0, 0],
      ],
      (x, y, z) => (fr(z * 30 + Math.atan2(x, y) * 0.5) < 0.22 ? C.wrapD : null),
    ),
    [
      rL(
        [
          [0.05, 0.09],
          [0.051, 0.12],
          [0.045, 0.18],
          [0.039, 0.205],
        ],
        16,
        2,
      ),
      C.inner,
      [0, 0, 0],
      [H, 0, 0],
    ],
    [new THREE.TorusGeometry(0.05, 0.006, 4, 16), C.red, [0, 0, 0.105], [0, 0, 0], [1, 1, 1]],
  ];
  // the fist: palm and back of the hand, a row of curled fingers with knuckles, the thumb wrapped over them.
  // d is the side: the palm faces -d·x (in toward the body when the arm hangs)
  const fist = (d) => [
    [s(0.026, 10, 8), C.skin, [0, 0, 0.004], [0, 0, 0], [0.9, 1.1, 1]],
    [RB(0.036, 0.062, 0.06, 0.016), C.skin, [d * 0.004, 0, 0.04]],
    [RB(0.04, 0.066, 0.034, 0.015), C.skin, [-d * 0.006, 0, 0.078]],
    ...[-1.5, -0.5, 0.5, 1.5].map((j) => [
      s(0.011, 8, 6),
      C.skin,
      [d * 0.012, j * 0.016, 0.092],
      [0, 0, 0],
      [1, 0.9, 1],
    ]),
    [
      new THREE.CapsuleGeometry(0.0125, 0.032, 3, 8),
      C.skin,
      [-d * 0.024, 0.026, 0.05],
      [H - 0.35, 0, d * 0.25],
    ],
  ];
  // legs: hakama thigh with pleats; the shin billows below the knee, then gathers into wrapped calves; tabi on a straw sandal
  const L = [
    rP(
      [
        rL(
          [
            [0, 0.075],
            [0.098, 0.07],
            [0.104, -0.05],
            [0.11, -0.2],
            [0.115, -0.33],
            [0.117, -0.41],
          ],
          18,
        ),
        C.hak,
      ],
      (x, y, z) => (fr((Math.atan2(x, z) * 5) / TAU_ + 0.1) < 0.07 ? C.hakD : null),
    ),
  ];
  const LL = [
    rP(
      [
        rL(
          [
            [0, 0.055],
            [0.112, 0.05],
            [0.117, -0.05],
            [0.115, -0.13],
            [0.104, -0.19],
            [0.08, -0.225],
            [0.058, -0.232],
          ],
          18,
        ),
        C.hak,
      ],
      (x, y, z) => (fr((Math.atan2(x, z) * 5) / TAU_ + 0.1) < 0.07 ? C.hakD : null),
    ),
    rP(
      [
        rL(
          [
            [0.062, -0.2],
            [0.058, -0.24],
            [0.05, -0.29],
            [0.046, -0.335],
          ],
          16,
          2,
        ),
        C.wrap,
      ],
      (x, y) => (fr(y * 32) < 0.25 ? C.wrapD : null),
    ),
    [new THREE.TorusGeometry(0.06, 0.008, 4, 16), C.red, [0, -0.222, 0], [H, 0, 0]],
  ];
  const LF = [
    [s(0.046, 12, 10), C.wrap, [0, 0, 0]],
    [c(0.046, 0.049, 0.085, 12), C.wrap, [0, -0.04, 0]],
    [
      new THREE.CapsuleGeometry(0.04, 0.13, 4, 12),
      C.tabi,
      [0, -0.108, 0.04],
      [H, 0, 0],
      [1.12, 1, 0.82],
    ],
    [RB(0.094, 0.02, 0.24, 0.009), C.sole, [0, -0.14, 0.04]],
    seg([-0.034, -0.105, 0.105], [0, -0.075, 0.06], 0.006, C.red),
    seg([0.034, -0.105, 0.105], [0, -0.075, 0.06], 0.006, C.red),
  ];
  // soft light baked into the vertex colours: faces turned from the sky are a little darker, so the forms read even in
  // the toon shader's flat bands (arms take their light from outside, as they hang)
  const lit = (g, sx = 0, sy = 1, sz = 0, k = 0.2) => {
    const N = g.attributes.normal,
      Cc = g.attributes.color;
    for (let i = 0; i < N.count; i++) {
      const v = 1 - k + k * (0.5 + 0.5 * (N.getX(i) * sx + N.getY(i) * sy + N.getZ(i) * sz));
      Cc.setXYZ(i, Cc.getX(i) * v, Cc.getY(i) * v, Cc.getZ(i) * v);
    }
    return g;
  };
  return {
    torso: lit(rW(torso)),
    chest: lit(rW(chest)),
    head: lit(head, 0, 1, 0.3, 0.14),
    hat: rW(hat).translate(0, -0.05, 0),
    A: lit(rW(A), 0.7, 0, -0.7),
    B: lit(rW(A), -0.7, 0, -0.7),
    AA: lit(rW(fore), 0.7, 0, -0.7, 0.16),
    BB: lit(rW(fore), -0.7, 0, -0.7, 0.16),
    AH: lit(rW(fist(1)), 0.7, 0, 0, 0.16),
    BH: lit(rW(fist(-1)), -0.7, 0, 0, 0.16),
    L: lit(rW(L)),
    LL: lit(rW(LL)),
    LF: lit(rW(LF), 0, 1, 0, 0.15),
    W: WEAPON.katana().clone(), // his own blade: the modelled katana (assets/arsenal.json), or the code-built one if that file is missing
  };
}

// Ren's face: calm and unreadable. Heavy lids cut across the top of the irises, level brows, a flat mouth, a small cold
// glint, and the old scar over his left cheek. Painted with shading: the lid casts a shadow on the eye, the iris darkens
// toward the top, the brows taper, the lips have two tones, and a light hatch of blush sits on each cheek
const renFace = () =>
  face((g) => {
    g.translate(128, 150);
    g.scale(1.28, 1.28);
    g.translate(-128, -140);
    const SKIN = '#f3c7a4',
      LINE = '#1a1320',
      SH = '#cf9478';
    for (const d of [-1, 1]) {
      const x = 128 + d * 40,
        y = 140,
        ix = x - d * 2;
      // the white of the eye, shaded grey-blue under the lid
      g.save();
      g.beginPath();
      g.ellipse(x, y, 19, 21, d * 0.08, 0, TAU);
      g.clip();
      g.fillStyle = '#fffaf0';
      g.fillRect(x - 24, y - 24, 48, 48);
      g.fillStyle = '#c9cde0';
      g.fillRect(x - 24, y - 24, 48, 17);
      // the iris: dark at the top, bright teal below, a ring round its edge
      const gr = g.createLinearGradient(0, y - 14, 0, y + 20);
      gr.addColorStop(0, '#0f3d3c');
      gr.addColorStop(0.45, '#1f7472');
      gr.addColorStop(1, '#5fd0c4');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(ix, y + 3, 13, 17, 0, 0, TAU);
      g.fill();
      g.strokeStyle = '#0c2a2a';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#0d0a12';
      g.beginPath();
      g.ellipse(ix, y + 4, 5.5, 9, 0, 0, TAU);
      g.fill();
      // the lid's shadow across the top of the eye
      g.fillStyle = 'rgba(40,24,40,0.45)';
      g.beginPath();
      g.ellipse(x, y - 9, 22, 9, 0, 0, TAU);
      g.fill();
      g.restore();
      // two glints: a sharp one and a small soft one
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(ix + 4, y + 1, 3, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.beginPath();
      g.arc(ix - 4, y + 12, 1.6, 0, TAU);
      g.fill();
      // the heavy upper lid: skin over the top third of the eye, so he always looks half-bored
      g.fillStyle = SKIN;
      g.beginPath();
      g.moveTo(x - d * 25, y - 3);
      g.quadraticCurveTo(x - d * 2, y - 10, x + d * 27, y - 6);
      g.lineTo(x + d * 27, y - 34);
      g.lineTo(x - d * 25, y - 34);
      g.closePath();
      g.fill();
      // the lash line: thick, thinning to the inner corner, with a flick at the outer corner
      g.fillStyle = LINE;
      g.beginPath();
      g.moveTo(x - d * 22, y - 2);
      g.quadraticCurveTo(x - d * 2, y - 11, x + d * 25, y - 8);
      g.lineTo(x + d * 32, y - 12);
      g.lineTo(x + d * 26, y - 3);
      g.quadraticCurveTo(x - d * 2, y - 4, x - d * 22, y - 2);
      g.fill();
      // the lower lash: a short fine line at the outer half
      g.strokeStyle = '#5a3a44';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + d * 4, y + 22);
      g.quadraticCurveTo(x + d * 14, y + 20, x + d * 19, y + 14);
      g.stroke();
      // a crease above the lid and a faint line under the eye
      g.strokeStyle = SH;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(x - d * 16, y - 15);
      g.quadraticCurveTo(x, y - 19, x + d * 20, y - 15);
      g.stroke();
      g.beginPath();
      g.moveTo(x - d * 12, y + 26);
      g.quadraticCurveTo(x + d * 2, y + 29, x + d * 14, y + 24);
      g.stroke();
      // level brows, tapering from a full inner end to a fine tip: no frown, no lift
      g.fillStyle = '#2b2430';
      g.beginPath();
      g.moveTo(128 + d * 19, y - 33);
      g.lineTo(128 + d * 21, y - 41);
      g.quadraticCurveTo(128 + d * 42, y - 42, 128 + d * 62, y - 39);
      g.quadraticCurveTo(128 + d * 42, y - 35, 128 + d * 19, y - 33);
      g.fill();
      // blush: a light hatch of three short strokes on each cheek
      g.strokeStyle = 'rgba(226,128,116,0.9)';
      g.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const hx = x + d * 4 + i * 7 - 7;
        g.beginPath();
        g.moveTo(hx + 3, y + 33);
        g.lineTo(hx - 2, y + 40);
        g.stroke();
      }
    }
    // nose: a shadow down one side, a nostril tick under the tip
    g.fillStyle = 'rgba(190,120,96,0.75)';
    g.beginPath();
    g.moveTo(125, 158);
    g.quadraticCurveTo(119, 172, 123, 180);
    g.lineTo(128, 180);
    g.quadraticCurveTo(124, 171, 127, 158);
    g.fill();
    g.strokeStyle = '#a8705c';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(124, 182);
    g.lineTo(133, 181);
    g.stroke();
    // mouth: one short flat line, a darker centre, and a soft lower-lip shadow under it
    g.strokeStyle = '#6a2e2a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(117, 198);
    g.quadraticCurveTo(128, 199.5, 139, 198);
    g.stroke();
    g.strokeStyle = 'rgba(200,120,104,0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(122, 205);
    g.quadraticCurveTo(128, 207, 134, 205);
    g.stroke();
    // the scar: a slash over the left cheek with two stitch marks
    g.strokeStyle = '#c7736a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(182, 156);
    g.lineTo(196, 184);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(181, 168);
    g.lineTo(192, 165);
    g.moveTo(186, 177);
    g.lineTo(196, 174);
    g.stroke();
  });

export { RSK, renBones, renFace, renFaceG };
