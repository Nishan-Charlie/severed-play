// The Drowned Barrow, where the Draugr King was buried with his ship: a mound on a frozen shore, seen with its front cut away.
// Shaped for him: his breath runs the length of the hall, so standing stones, a cairn and a fallen beam are set about unevenly to
// stand behind. A frozen stream wanders through from the back to the near side: it carries the hero's feet away, and the
// king's too if he swings on it. Five places in the roof can give way (spots); daylight is the one thing that makes him small.
import { THREE, rnd, TAU } from '../../core/core.js';
import { round, outline, banks, brush } from './land.js';
import { piece } from './index.js';

const R = round([
    [0, 12.6],
    [28, 14.6],
    [58, 18.2],
    [92, 17.2],
    [118, 13.2],
    [146, 13.8],
    [172, 16.4],
    [200, 14.2],
    [228, 16.6],
    [256, 18.4],
    [284, 14],
    [312, 13],
    [336, 16.4],
  ]),
  tall = round([
    [0, 0.1],
    [30, 0.25],
    [60, 0.9],
    [90, 2.2],
    [120, 4.2],
    [150, 5],
    [185, 4.4],
    [215, 5.2],
    [245, 3.4],
    [275, 1.7],
    [305, 0.5],
    [335, 0.15],
  ]);
// the stream: [x, z, half its width]
const RUN = [
    [10.5, -13, 0.9],
    [8, -8.6, 1.2],
    [3.6, -5.2, 1.5],
    [-0.6, -3.4, 1.1],
    [-4, -0.6, 1.3],
    [-4.8, 3.4, 1.9],
    [-2.6, 7, 1.4],
    [-3.6, 11, 1.2],
    [-7, 15.5, 1.8],
  ],
  LINE = [];
{
  const c = new THREE.CatmullRomCurve3(RUN.map(([x, z, w]) => new THREE.Vector3(x, w, z)));
  for (let i = 0; i <= 60; i++) {
    const p = c.getPoint(i / 60);
    LINE.push([p.x, p.z, p.y + 0.16 * Math.sin(i * 1.7)]);
  }
}
/** where the roof can open: the first is where his head goes through, the others follow in this order */
const SPOTS = [
  [1.6, 2.4, 2.5],
  [-8.6, -4.6, 2.1],
  [9.8, 3.2, 2.3],
  [-9.4, 6.4, 1.9],
  [5.2, -9.4, 2.0],
];
const SNOW = ['#d9e4ea', '#c5d5de', '#e6eef1'],
  ROCK = ['#4d5660', '#414952', '#59626b'],
  EARTH = ['#4b433e', '#3d3733'];

// daylight falling in: a slanting shaft that fades toward the roof, and the pool it makes. Added light, so black is nothing
function shaft(x, z, r) {
  const n = 18,
    p = [],
    c = [],
    ix = [];
  for (const [y, k, l, dx, dz] of [
    [0.05, 1, 0.2, 0, 0],
    [5, 0.86, 0.13, 1.7, -1.5],
    [12, 0.62, 0, 4.2, -3.6],
  ])
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU,
        q = k * r * (1 + 0.1 * Math.sin(a * 3 + x));
      p.push(x + dx + Math.sin(a) * q, y, z + dz + Math.cos(a) * q);
      c.push(l * 1.0, l * 0.93, l * 0.74);
    }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i;
      ix.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  const o = p.length / 3;
  p.push(x, 0.09, z);
  c.push(0.36, 0.335, 0.265);
  for (const [k, l] of [
    [0.8, 0.3],
    [1.06, 0],
  ])
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU,
        q = k * r * (1 + 0.1 * Math.sin(a * 3 + x));
      p.push(x + Math.sin(a) * q, 0.09, z + Math.cos(a) * q);
      c.push(l, l * 0.93, l * 0.74);
    }
  for (let i = 0; i < n; i++) {
    const a = o + 1 + i,
      b = a + n + 1;
    ix.push(o, a, a + 1, a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
}

export const BARROW = {
  name: 'The Drowned Barrow',
  phase: 8, // see PH in world/daylight.js
  poly: () => outline(R),
  // what stands behind the banks: bare and snowed-on trees, broken rock
  leaf: ['#7f97a3', '#93a9b3', '#6d8591'],
  tf: { oak: 0.02, umbr: 0.02, block: 0.02, old: 0.02, bare: 5, pine: 0.02, fir: 0.02 },
  edge: { cliff: 2, trees: 2 },
  fall: 0xdfeaf0,
  lamps: [
    [13.6, 7.6],
    [8.6, -9.9],
    [-3.4, -12],
    [-13.2, 6.6],
  ],
  solids: [
    { id: 'stoneA', x: 6.4, z: 6.2, r: 0.8, hard: 1 },
    { id: 'stoneC', x: -9.2, z: -8.4, r: 0.85, hard: 1 },
    { id: 'beam', x: 11.4, z: -3.2, r: 1.5, hard: 1 },
    { id: 'cairn', x: -10.6, z: 2.4, r: 1.0, hard: 1 },
    { id: 'throne', x: 5.9, z: -12.9, r: 1.2, hard: 1 },
    { id: 'stoneB', x: -0.8, z: -9.6, r: 0.75, hard: 1 },
  ],
  ice: (x, z) => LINE.some(([a, b, w]) => Math.hypot(x - a, z - b) < w * 0.92),
  floor(g, sh, K, S) {
    const { blot, path } = brush(g, K, S);
    g.fillStyle = '#5b6168';
    g.fillRect(-1500, -1500, 3000, 3000);
    for (let i = 0; i < 300; i++) {
      const a = rnd(TAU),
        r = Math.sqrt(Math.random()) * 20;
      blot(
        Math.sin(a) * r,
        Math.cos(a) * r,
        rnd(0.5, 2),
        ['#666d74', '#50565d', '#6d6a66', '#4a4f57'][i & 3],
        rnd(0.2, 0.45),
        0.6,
        rnd(TAU),
      );
    }
    // the hall was paved once, in one corner only: uneven slabs running from the throne, broken off before the middle
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 5; j++) {
        const x = 5.4 - i * 0.55 + j * 1.35 + rnd(-0.1, 0.1),
          z = -13 + i * 1.3 + j * 0.45 + rnd(-0.1, 0.1);
        if (Math.random() < 0.08 + i * 0.06) continue;
        blot(x, z, 0.72, '#30363d', 0.9, 0.82, 0.35, 0.05);
        blot(
          x - 0.03,
          z - 0.04,
          0.64,
          ['#949ca3', '#868f97', '#a0a6a9'][(i + j * 2) % 3],
          0.85,
          0.82,
          0.35,
          0.06,
        );
      }
    // snow blown in from the near side and lying along the walls, deep on the left
    sh.walk(0, 0.7, (a, x, z, i) => {
      const k = Math.max(0, Math.cos(a - 5.4) * 1.1 + Math.sin(a * 4 + 1) * 0.5 + 0.5);
      for (let j = 0; j < 3; j++) {
        const d = rnd(0, 0.5 + k * 2.6),
          l = Math.hypot(x, z);
        blot(
          x - (x / l) * d,
          z - (z / l) * d,
          rnd(0.4, 1.2),
          SNOW[(i + j) % 3],
          rnd(0.4, 0.85),
          0.7,
          rnd(TAU),
        );
      }
    });
    for (const [x, z, r] of [
      [-11, 9, 2.6],
      [-8.8, 11, 2],
      [2.6, 10.6, 1.7],
      [13, 6.6, 1.8],
      [-13.5, -4, 1.9],
    ]) {
      blot(x, z, r * 1.1, '#b4c5cf', 0.6, 0.6, rnd(TAU));
      blot(x - 0.1, z - 0.15, r * 0.85, '#e2ecf0', 0.75, 0.6, rnd(TAU));
    }
    // the stream: a frosted rim, deep ice, light lying on it, cracks
    for (const [k, o, c, al] of [
      [1.45, 0, '#c9dae2', 0.5],
      [1.16, 0, '#eef7fa', 0.8],
      [0.98, 0, '#4f8ea8', 0.95],
      [0.72, 0, '#3b7590', 0.6],
    ])
      for (const [x, z, w] of LINE) blot(x + o, z, w * k, c, al, 0.95, 0, 0.05);
    for (let i = 2; i < 60; i += 4) {
      const [x, z, w] = LINE[i];
      blot(x - w * 0.25, z - w * 0.2, w * 0.42, '#a8dcec', 0.35, 0.4, 0.8, 0.2);
      path(
        [
          [x - w * 0.8, z + rnd(-0.4, 0.4)],
          [x + rnd(-0.3, 0.3), z + rnd(-0.3, 0.3)],
          [x + w * 0.8, z + rnd(-0.5, 0.5)],
        ],
        0.06,
        '#e8f8fc',
        0.8,
      );
    }
    // the drag marks of his ship, and his own footsteps, from the throne to the light and back
    for (const o of [-0.5, 0.5])
      path(
        [
          [-9 + o, -12],
          [-7.6 + o, -6.5],
          [-9 + o, -1],
          [-13 + o, 3],
        ],
        0.22,
        '#33373d',
        0.5,
      );
    for (let i = 0; i < 26; i++) {
      const u = i / 26,
        x = 6.4 - u * 9 + Math.sin(u * 7) * 1.4,
        z = -10.5 + u * 16;
      blot(x + (i & 1 ? 0.24 : -0.24), z, 0.17, '#343a41', 0.55, 1.6, 0.4);
    }
    for (let i = 0; i < 90; i++) {
      const a = rnd(TAU),
        r = rnd(3, 16);
      blot(Math.sin(a) * r, Math.cos(a) * r, rnd(0.05, 0.13), i & 1 ? '#8c949b' : '#3d434a', 0.8);
    }
  },
  build(c) {
    const { put, thin, sh, ground, puff, ticks, home, single, grp, own } = c,
      land = banks({
        shape: sh,
        tall,
        reach: 16,
        col: (x, y, z, ny, j) => {
          const n = Math.sin(x * 0.9 + z * 1.7) + Math.sin(z * 0.6 - x * 1.1);
          if (j < 1) return '#565d65';
          if (ny > 0.8 && (y > 1.2 || z > 4)) return SNOW[n > 0.6 ? 2 : n > -0.4 ? 0 : 1];
          return ny < 0.55 ? ROCK[n > 0 ? 0 : 1] : n > 0.3 ? ROCK[2] : EARTH[n > -0.6 ? 0 : 1];
        },
      });
    ground(land.g);
    const H = land.height,
      polar = (deg, d) => {
        const a = (deg * TAU) / 360,
          r = land.rad(a) + d;
        return [Math.sin(a) * r, Math.cos(a) * r, a];
      },
      on = (n, deg, d, turn = 0, s = 1, sink = 0) => {
        const [x, z, a] = polar(deg, d);
        (n === 'candles' ? thin : put)(piece(n), x, H(x, z) - sink, z, a + Math.PI + turn, s);
      };
    // back left: his ship, bow toward us and leaning, the stern still under the hill
    {
      const [x, z] = polar(214, 2.5);
      put(piece('ship'), x, H(x, z) * 0.3 - 0.35, z, -0.62, 1.55);
    }
    // back right of the middle: the throne, not quite facing the hall
    put(piece('throne'), 5.9, 0, -12.9, -0.62, 1.35);
    on('candles', 150, -0.1, 0, 1.2);
    on('candles', 166.5, 0.1, 1.4, 1);
    on('candles', 192, 0, 2, 0.9);
    on('grave', 171, 0.35, 0.3, 1.15);
    on('grave', 236, 0.5, -0.4, 1.05);
    on('grave', 104, 0.9, 0.6, 0.95);
    // roots through the roof line, and what is left of the timber that held it
    on('root', 134, 0.9, 0.1, 1.3);
    on('root', 184, 1.6, -0.3, 1.05);
    on('root', 251, 1.0, 0.3, 1.2);
    on('root', 98, 1.8, -0.2, 0.9);
    for (const [deg, d, t, s, y] of [
      [143, 3, 0.4, 1.25, 1.9],
      [196, 3.8, -0.2, 1.4, 2.6],
      [122, 2.8, -0.7, 1.05, 1.4],
    ]) {
      const [x, z, a] = polar(deg, d);
      put(piece('roofbeam'), x, H(x, z) + y * 0.12, z, a + t, s);
    }
    // stones on the rim, no two the same distance apart
    for (const [n, deg, d, t, s] of [
      ['menhirB', 78, 0.9, 0.3, 1.1],
      ['menhirA', 66, 1.8, -0.4, 0.9],
      ['menhirC', 266, 1.2, 0.2, 1],
      ['menhirB', 281, 0.8, -0.5, 0.95],
      ['cairn', 47, 1.4, 0, 0.75],
      ['menhirB', 312, 1.4, 1.2, 0.55],
    ])
      on(n, deg, d, t, s, 0.1);
    // ice: heaped where the stream comes in, sharp along the left, low on the near side
    for (const [deg, d, t, s] of [
      [139, 0.2, 0, 1.25],
      [127, 0.6, 1, 0.9],
      [241, 0.3, 2, 0.8],
      [272, 0.4, 0.5, 0.9],
      [290, 0.5, 1.5, 0.7],
      [297, 1, 3, 0.5],
      [334, 0.5, 0.4, 0.42],
      [328, 0.9, 2, 0.5],
      [18, 0.6, 1, 0.38],
      [36, 0.7, 2.4, 0.5],
      [88, 0.4, 0, 0.75],
    ])
      on('iceshard', deg, d, t, s, 0.05);
    // to stand behind
    single('stoneA', piece('menhirA'), 6.4, 6.2, -0.5, 1.12);
    single('stoneC', piece('menhirC'), -9.2, -8.4, 0.35, 1.05);
    single('beam', piece('roofbeam'), 11.4, -3.2, 1.05, 0.95);
    single('cairn', piece('cairn'), -10.6, 2.4, 0.2, 1.15);
    single('stoneB', piece('menhirB'), -0.8, -9.6, 0.25, 1.15);
    // fires in iron bowls, lit for a dead man
    for (const [x, z] of BARROW.lamps) put(piece('brazier'), x, 0, z, x * 2, 1.1);
    // the light is there from the start, black, so nothing new is built when the roof goes
    const spots = SPOTS.map(([x, z, r]) => {
      const m = new THREE.MeshBasicMaterial({
          vertexColors: true,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
        g = shaft(x, z, r),
        o = new THREE.Mesh(g, m);
      m.color.setScalar(0);
      o.renderOrder = 4;
      grp.add(o);
      own.push(g);
      return { x: home.x + x, z: home.z + z, r, on: false, k: 0, m };
    });
    let next = 0;
    ticks.push((t, dt) => {
      for (const s of spots) {
        s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 5 : 1.6));
        s.m.color.setScalar(s.k * (0.94 + 0.06 * Math.sin(t * 1.3 + s.x)));
        if (s.on && Math.random() < dt * 7) {
          const a = rnd(TAU),
            d = Math.sqrt(Math.random()) * s.r;
          puff(1, s.x + Math.sin(a) * d, rnd(0.6, 4), s.z + Math.cos(a) * d, 0xfff2cf, {
            spd: 0.2,
            up: -0.1,
            size: 0.09,
            life: 2,
            power: 1,
          });
        }
      }
      // fine snow sifts through the roots
      if ((next -= dt) < 0) {
        next = rnd(0.06, 0.18);
        puff(1, home.x + rnd(-15, 15), rnd(4, 6), home.z + rnd(-13, 12), 0xe8f2f6, {
          spd: 0.35,
          up: -0.2,
          size: 0.1,
          life: 4,
          grav: 0.9,
          power: 1,
        });
      }
    });
    return { spots };
  },
};
