// The Sodden Hollow, where Zhu Bajie sleeps it off: a farm at the bottom of a wet valley.
// Shaped for him: open ground in the middle for his sweeps, and an old persimmon, an ox cart, a millstone and a trough set
// off to the sides, because Belly Rush only stops early against something heavy. Mud in two hollows slows the hero, not him.
// The far side climbs in flooded terraces, a fallen farmhouse shoulders in from the right, the near side stays low.
import { THREE, rnd, TAU } from '../../core/core.js';
import { round, outline, banks, brush } from './land.js';
import { piece } from './index.js';

const R = round([
    [0, 13.4],
    [35, 17.6],
    [70, 18.4],
    [100, 14.2],
    [130, 13],
    [165, 17],
    [195, 18.6],
    [225, 14.8],
    [250, 12.6],
    [285, 15.4],
    [318, 19],
    [345, 15.6],
  ]),
  MUD = [
    [-6.2, 4.6, 2.7],
    [-8.4, 3, 1.9],
    [-4.1, 6, 1.7],
    [7.4, -7.6, 1.9],
    [9.1, -6.5, 1.2],
  ];
const tall = round([
    [0, 0.12],
    [30, 0.35],
    [62, 1.1],
    [95, 0.9],
    [128, 2.2],
    [160, 3.2],
    [200, 2.6],
    [236, 3.4],
    [262, 2.4],
    [292, 1],
    [325, 0.25],
  ]),
  terr = (a) => {
    const d = ((((a * 360) / TAU) % 360) + 360) % 360;
    return d > 138 && d < 214 ? 4 : 0;
  };
const GRASS = ['#6f7f42', '#5d6e3a', '#7d8646'],
  EARTH = ['#7a5c40', '#6a4e36'];

export const HOLLOW = {
  name: 'The Sodden Hollow',
  phase: 7, // time of day, see PH in world/daylight.js
  poly: () => outline(R),
  solids: [
    { id: 'tree', x: 7.4, z: 4.9, r: 0.75, hard: 1 },
    { id: 'cart', x: -9.4, z: -5, r: 1.5 },
    { id: 'mill', x: 2.6, z: -12.2, r: 1.15, hard: 1 },
    { id: 'trough', x: 11.2, z: -0.6, r: 0.95 },
  ],
  mud: (x, z) => MUD.some(([a, b, r]) => Math.hypot(x - a, z - b) < r),
  floor(g, sh, K, S) {
    const { blot, path } = brush(g, K, S);
    g.fillStyle = '#80623f';
    g.fillRect(-1500, -1500, 3000, 3000);
    for (let i = 0; i < 260; i++) {
      const a = rnd(TAU),
        r = Math.sqrt(Math.random()) * 20;
      blot(
        Math.sin(a) * r,
        Math.cos(a) * r,
        rnd(0.5, 1.9),
        ['#8d6e48', '#735538', '#694d33', '#957850'][i & 3],
        rnd(0.2, 0.45),
        0.6,
        rnd(TAU),
      );
    }
    // the ploughed strip on the right, its furrows bending round the tree
    for (let i = 0; i < 9; i++) {
      const o = i * 0.85;
      path(
        [
          [9.6 + o * 0.5, 13 - o * 0.2],
          [8.8 + o, 9.5],
          [10 + o, 6],
          [10.4 + o, 2.4],
        ],
        0.34,
        '#5b4129',
        0.75,
      );
      path(
        [
          [9.9 + o * 0.5, 13 - o * 0.2],
          [9.15 + o, 9.5],
          [10.35 + o, 6],
          [10.75 + o, 2.4],
        ],
        0.14,
        '#a3835a',
        0.5,
      );
    }
    // grass creeping in from the edge, thick on the left and at the back, thin where feet go
    sh.walk(0, 0.7, (a, x, z, i) => {
      const k = Math.max(0, Math.sin(a * 2 + 1) + Math.sin(a * 5 + 2) * 0.6 + 0.7);
      for (let j = 0; j < 3; j++) {
        const d = rnd(0, 0.6 + k * 2.4),
          l = Math.hypot(x, z);
        blot(
          x - (x / l) * d,
          z - (z / l) * d,
          rnd(0.35, 1.1),
          GRASS[(i + j) % 3],
          rnd(0.4, 0.85),
          0.7,
          rnd(TAU),
        );
      }
    });
    // the way worn from the farmhouse door across to the gap in the wall, and the cart's two wheels
    path(
      [
        [9.5, -9],
        [5, -4.5],
        [1.5, -1],
        [-3, 1.5],
        [-6, 8],
        [-10.5, 13.5],
      ],
      2.6,
      '#9a7c54',
      0.4,
    );
    for (const o of [-0.62, 0.62]) {
      path(
        [
          [-9.4 + o, -3.4],
          [-8 + o, 0.2],
          [-3.6 + o, 2],
          [1.5 + o, 5.5],
          [2.5 + o, 11],
          [1.8 + o, 15],
        ],
        0.26,
        '#55391f',
        0.75,
      );
      path(
        [
          [-9.2 + o, -3.4],
          [-7.8 + o, 0.2],
          [-3.4 + o, 2],
          [1.7 + o, 5.5],
          [2.7 + o, 11],
          [2 + o, 15],
        ],
        0.08,
        '#b19268',
        0.5,
      );
    }
    // the wallow and the hollow by the terraces: churned rim, dark mud, a skin of water
    for (const [x, z, r] of MUD) blot(x, z, r * 1.28, '#5f4429', 0.8, 0.95, rnd(TAU), 0.1);
    for (const [x, z, r] of MUD) blot(x, z, r * 1.06, '#45301f', 0.95, 0.95, rnd(TAU), 0.08);
    for (const [x, z, r] of MUD)
      blot(x - r * 0.1, z - r * 0.05, r * 0.6, '#5a5348', 0.75, 0.6, 0.4, 0.2);
    for (const [x, z, r] of MUD)
      blot(x - r * 0.2, z - r * 0.2, r * 0.32, '#8b8d84', 0.55, 0.35, 0.3, 0.2);
    // puddles, trotter marks and spilt straw
    for (const [x, z, r] of [
      [-1.4, -7.6, 0.9],
      [4.2, 9.2, 0.7],
      [-11.5, 7.6, 0.8],
      [0.8, 3.4, 0.45],
      [12.8, 7.4, 0.6],
      [-2.6, -13, 0.8],
    ]) {
      blot(x, z, r * 1.25, '#57402a', 0.8);
      blot(x, z, r, '#6f7770', 0.85);
      blot(x - 0.15, z - 0.1, r * 0.5, '#a5aca4', 0.6, 0.4);
    }
    for (let i = 0; i < 34; i++) {
      const u = i / 34,
        x = -6 + u * 13 + Math.sin(u * 9) * 1.6 + (i & 1 ? 0.35 : -0.35),
        z = 5 - u * 9 + Math.cos(u * 7) * 1.2;
      for (const o of [-0.12, 0.12]) blot(x + o, z, 0.13, '#4b3320', 0.65, 1.5, -0.9);
    }
    g.globalAlpha = 0.8;
    for (let i = 0; i < 240; i++) {
      const c = i % 3 ? [9, -8, 4.2] : [-8.6, -4.4, 2.6],
        a = rnd(TAU),
        r = Math.sqrt(Math.random()) * c[2],
        x = K + (c[0] + Math.sin(a) * r) * S,
        z = K + (c[1] + Math.cos(a) * r) * S;
      g.strokeStyle = i & 1 ? '#c9aa5c' : '#a58642';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, z);
      g.lineTo(x + rnd(-8, 8), z + rnd(-6, 6));
      g.stroke();
    }
    g.globalAlpha = 1;
  },
  build(c) {
    const { put, thin, sh, ground, water, puff, ticks, home, single } = c,
      land = banks({
        shape: sh,
        tall,
        step: terr,
        col: (x, y, z, ny, j) => {
          const n = Math.sin(x * 0.9 + z * 1.7) + Math.sin(z * 0.6 - x * 1.1);
          if (j < 1) return '#75583a';
          return ny < 0.72 ? EARTH[n > 0 ? 0 : 1] : GRASS[n > 0.5 ? 0 : n > -0.6 ? 1 : 2];
        },
      });
    ground(land.g);
    const H = land.height,
      polar = (deg, d) => {
        const a = (deg * TAU) / 360,
          r = land.rad(a) + d;
        return [Math.sin(a) * r, Math.cos(a) * r, a];
      },
      // stands a piece d metres outside the floor on that side, facing in, with its own turn and size
      on = (n, deg, d, turn = 0, s = 1, sink = 0) => {
        const [x, z, a] = polar(deg, d);
        (n === 'reeds' || n === 'rice' ? thin : put)(
          piece(n),
          x,
          H(x, z) - sink,
          z,
          a + Math.PI + turn,
          s,
        );
      };
    // water lies in the terraces
    for (const [d0, d1, a0, a1] of [
      [1.1, 2.1, 143, 176],
      [3.4, 4.4, 150, 208],
      [5.7, 6.7, 140, 196],
    ]) {
      const v = [],
        n = 16;
      for (let i = 0; i <= n; i++) {
        const deg = a0 + ((a1 - a0) * i) / n,
          t = Math.min(1, Math.min(i, n - i) / 3),
          m = (d0 + d1) / 2,
          w = ((d1 - d0) / 2) * t + 0.02;
        for (const e of [-w, w]) {
          const [x, z] = polar(deg, m + e),
            q = polar(deg, m);
          v.push(x, H(q[0], q[1]) + 0.12, z);
        }
      }
      water(v, '#8fa5a2');
      for (let i = 0; i < 15; i++)
        on(
          'rice',
          a0 + 3 + ((a1 - a0 - 6) * i) / 14 + rnd(-1, 1),
          rnd(d0 + 0.1, d1 - 0.1),
          rnd(TAU),
          rnd(0.9, 1.3),
        );
    }
    // right: the farmhouse, half down, and what fell out of it
    {
      const [x, z] = polar(116, 2.6);
      put(piece('hut'), x, H(x, z) * 0.5 - 0.1, z, -1.05, 1.35);
    }
    on('sheaf', 98, 0.5, 0.3, 1.1);
    on('sheaf', 94, 1.2, 2, 0.95);
    on('sheaf', 96.5, 0.0, 1, 0.8);
    on('scarecrow', 62, 1.6, -0.5, 1.1);
    for (let i = 0; i < 11; i++)
      on('cabbage', 44 + i * 2.6 + rnd(-0.6, 0.6), 0.5 + (i % 3) * 0.75, rnd(TAU), rnd(0.8, 1.15));
    // left: a bamboo fence that gives out, then reeds round the wallow's drain
    for (const [n, deg, d, t, s] of [
      ['fenceA', 291, 0.5, 0.1, 1.1],
      ['fenceA', 282, 0.75, -0.1, 1.1],
      ['fenceB', 273, 0.6, 0.12, 1.1],
      ['fenceC', 262, 1.2, 0.5, 1.1],
      ['fenceA', 247, 0.7, -0.12, 1.1],
      ['fenceB', 237.5, 0.6, 0.05, 1.05],
      ['fenceA', 79, 0.7, 0.08, 1.1],
      ['fenceC', 72, 0.9, -0.25, 1.05],
    ])
      on(n, deg, d, t, s, 0.05);
    for (let i = 0; i < 17; i++)
      on('reeds', 298 + i * 2.1 + rnd(-1, 1), rnd(-0.2, 1.7), rnd(TAU), rnd(0.65, 1.05));
    for (let i = 0; i < 6; i++) on('reeds', 218 + i * 2.6, rnd(0.2, 1.4), rnd(TAU), rnd(0.8, 1.2));
    // near side: a low dry wall, tumbled in the middle where the cart came through
    for (const [n, deg, d, t] of [
      ['drywallA', 342, 0.35, 0.05],
      ['drywallC', 351, 0.3, -0.06],
      ['drywallB', 1, 0.5, 0.3],
      ['drywallC', 19, 0.4, 0.02],
      ['drywallA', 28.5, 0.45, 0.1],
      ['drywallB', 37, 0.8, -0.5],
    ])
      on(n, deg, d, t, 1.05, 0.04);
    // the jars he has emptied, in a trail that ends where he was lying
    for (const [n, x, z, t, s] of [
      ['jar', -11.6, 9.2, 0, 1.1],
      ['jar', -12.3, 8.2, 1, 0.9],
      ['jarBroken', -10.6, 10.1, 2, 1],
      ['jarBroken', -3.4, 9.6, 0.4, 0.8],
      ['jar', 11.8, -5, 2.2, 1],
      ['jarBroken', 10.4, -4.6, 4, 0.9],
    ])
      put(piece(n), x, 0, z, t, s);
    on('jar', 90, 0.7, 0, 1.15);
    // what he can crash into
    single('tree', piece('persimmon'), 7.4, 4.9, 0.5, 1.12);
    single('cart', piece('cart'), -9.4, -5, 0.95, 1.05);
    single('mill', piece('millstone'), 2.6, -12.2, -0.6, 1.15);
    single('trough', piece('trough'), 11.2, -0.6, 1.25, 1.1);
    // the wallow breathes, and leaves come off the persimmon
    let next = 0;
    ticks.push((t, dt) => {
      if (Math.random() < dt * 1.6) {
        const [x, z, r] = MUD[(Math.random() * MUD.length) | 0],
          a = rnd(TAU),
          d = Math.random() * r * 0.7;
        puff(3, home.x + x + Math.sin(a) * d, 0.08, home.z + z + Math.cos(a) * d, 0x6b5138, {
          spd: 0.4,
          up: 0.9,
          size: 0.3,
          life: 0.45,
          power: 0.5,
        });
      }
      if ((next -= dt) < 0) {
        next = rnd(0.5, 1.6);
        puff(1, home.x + 8.4 + rnd(-1.5, 1.5), 4.2, home.z + 4.8 + rnd(-1, 1), 0xb5642c, {
          spd: 0.4,
          up: 0,
          size: 0.16,
          life: 4,
          grav: 1.1,
          power: 1,
        });
      }
    });
  },
};
