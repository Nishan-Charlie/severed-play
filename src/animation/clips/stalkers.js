// How the thin and the small ones move. Same format as clips/bajie.js. The heron stands on one leg and stabs; the crab goes
// sideways behind its door; the mantis waits; the spider tiptoes; the thistle rolls up; the gourd holds its breath.
import { V } from '../../core/core.js';
const sn = Math.sin,
  cs = Math.cos,
  TAU = Math.PI * 2,
  side = (l, k = 1) => V(l * k, 1.2, 0),
  // a leg that arches up and out from the body
  arch = (n, off, x) => ({ up: 'leg' + n, lo: 'shin' + n, foot: 'foot' + n, off, hint: side(x) });

export const HERON = {
  view: 2.9,
  stride: 1.25,
  lift: 0.34,
  duty: 0.6,
  legs: [
    { up: 'legL', lo: 'shinL', foot: 'footL', off: 0, hint: V(0, 0, -1) },
    { up: 'legR', lo: 'shinR', foot: 'footR', off: 0.5, hint: V(0, 0, -1) },
  ],
  lag: { crest: [10, 0.3, 2, 1, 1], tail: [12, 0.35, 1.5, 1, 0] },
  idle(t, add) {
    // one leg up, neck in a slow S, and quick little looks
    const l = Math.round(sn(t * 0.8) * 1.6) * 24;
    add({
      'footL@': [-0.08, 0.42, 0.1],
      footL: [50, 0, 0],
      'root@': [-0.08, sn(t * 1.3) * 0.015, 0],
      hips: [0, 0, 2],
      n1: [8 + sn(t * 1.3) * 3, l * 0.3, 0],
      n2: [-14, l * 0.3, 0],
      n3: [10, l * 0.4, 0],
      head: [4, 0, sn(t * 0.8) * 6],
    });
  },
  // the head stays where it is in the air while the body walks out from under it
  walk(g, add) {
    const s = ((g * 2) % 1) * 2 - 1;
    add({
      hips: [6, 0, sn(g * TAU) * 3],
      n1: [14 + s * 12, 0, 0],
      n2: [-8 - s * 10, 0, 0],
      n3: [2 - s * 6, 0, 0],
      head: [-2, 0, 0],
      'root@': [0, Math.abs(sn(g * TAU)) * 0.04, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.3, 0],
        hips: [-10, 0, sn(t * 5) * 8],
        n1: [40, 0, 0],
        n2: [50, sn(t * 6) * 20, 0],
        n3: [20, 0, 0],
        head: [10, 0, sn(t * 6) * 20],
        wingL: [0, 0, 60],
        wingR: [0, 0, -60],
      }),
  },
  clips: {
    // three stabs, each aimed again: the neck folds, waits, and is simply there
    peck: {
      w: [
        [
          0.5,
          {
            hips: [-8, 0, 0],
            'root@': [0, -0.04, -0.12],
            n1: [-34, 0, 0],
            n2: [58, 0, 0],
            n3: [48, 0, 0],
            head: [-58, 0, 0],
            'footL@': [0, 0.16, 0.1],
          },
        ],
        [
          1,
          {
            hips: [-12, 0, 0],
            'root@': [0, -0.06, -0.18],
            n1: [-44, 0, 0],
            n2: [70, 0, 0],
            n3: [56, 0, 0],
            head: [-66, 0, 0],
            jaw: [6, 0, 0],
            'footL@': [0, 0.2, 0.2],
          },
        ],
      ],
      h: [
        [
          0.05,
          {
            hips: [22, 0, 0],
            'root@': [0, -0.1, 0.24],
            n1: [44, 0, 0],
            n2: [26, 0, 0],
            n3: [6, 0, 0],
            head: [-34, 0, 0],
            'footL@': [0, 0, 0.42],
          },
          'lin',
        ],
        [
          0.2,
          {
            hips: [20, 0, 0],
            'root@': [0, -0.1, 0.2],
            n1: [40, 0, 0],
            n2: [24, 0, 0],
            n3: [6, 0, 0],
            head: [-32, 0, 0],
            'footL@': [0, 0, 0.42],
          },
        ],
        [0.6, {}],
      ],
    },
    // beats you off with both wings and hops back over its own legs
    buffet: {
      w: [
        [
          1,
          {
            'root@': [0, -0.16, 0],
            hips: [-22, 0, 0],
            wingL: [0, 40, 100],
            wingR: [0, -40, -100],
            'wingL*': 1.9,
            'wingR*': 1.9,
            n1: [-10, 0, 0],
            n2: [20, 0, 0],
            n3: [20, 0, 0],
            head: [-10, 0, 0],
            jaw: [16, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.08,
          {
            'root@': [0, 0.16, 0],
            hips: [-6, 0, 0],
            wingL: [0, 60, -10],
            wingR: [0, -60, 10],
            'wingL*': 2,
            'wingR*': 2,
            n1: [10, 0, 0],
            jaw: [20, 0, 0],
            'footL@': [0, 0.2, 0.2],
            'footR@': [0, 0.2, 0.2],
          },
          'lin',
        ],
        [
          0.2,
          {
            wingL: [0, 40, 90],
            wingR: [0, -40, -90],
            'wingL*': 2,
            'wingR*': 2,
            'root@': [0, 0.22, 0],
            'footL@': [0, 0.26, 0.1],
            'footR@': [0, 0.26, 0.1],
          },
        ],
        [0.32, { wingL: [0, 60, -10], wingR: [0, -60, 10] }, 'lin'],
        [0.7, {}],
      ],
    },
  },
  die: [
    [
      0.4,
      { hips: [0, 0, 40], n1: [40, 0, 30], n2: [40, 0, 0], wingL: [0, 0, 90], wingR: [0, 0, -60] },
    ],
    [
      0.9,
      {
        root: [0, 0, 84],
        'root@': [0.3, 0.12, 0],
        n1: [30, 0, 20],
        n2: [20, 0, 20],
        head: [0, 0, 20],
        'footL@': [-0.8, 0.1, 0.2],
        'footR@': [-0.9, 0.1, -0.1],
      },
      'in',
    ],
  ],
};

const guardUp = { armL: [0, 0, 0], foreL: [0, 0, 0], door: [0, 0, 0] };
export const CRAB = {
  view: 2.1,
  s: 1.1,
  stride: 0.55,
  lift: 0.13,
  legs: [
    arch('AL', 0, 1),
    arch('AR', 0.5, -1),
    arch('BL', 0.5, 1),
    arch('BR', 0, -1),
    arch('CL', 0, 1),
    arch('CR', 0.5, -1),
  ],
  lag: { eyeL: [16, 0.25, 1.5, 1.5, 0], eyeR: [16, 0.25, 1.5, 1.5, 0] },
  idle(t, add) {
    // peers round the door, one eye at a time, and taps with the claw
    const p = sn(t * 0.7);
    add({
      ...guardUp,
      'root@': [p * 0.07, sn(t * 2) * 0.02, 0],
      root: [0, p * 6, p * 3],
      eyeL: [0, 0, p * -14],
      eyeR: [0, 0, p * -14],
      armR: [sn(t * 1.4) * 6, 0, 0],
      clawR: [sn(t * 1.4) * 8, 0, 0],
      nipR: [0, Math.max(0, sn(t * 5)) * 18, 0],
      mouth: [sn(t * 9) * 8, 0, 0],
    });
  },
  walk(g, add) {
    add({
      ...guardUp,
      'root@': [0, Math.abs(sn(g * TAU)) * 0.04, 0],
      root: [0, 0, sn(g * TAU) * 4],
      nipR: [0, 10, 0],
      clawR: [-14, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.2, 0],
        root: [-8, 0, sn(t * 5) * 6],
        armL: [20, 50, 0],
        door: [-30, 40, 0],
        armR: [30, 0, 0],
        eyeL: [0, 0, sn(t * 8) * 30],
        eyeR: [0, 0, sn(t * 8 + 2) * 30],
      }),
  },
  clips: {
    // the claw comes round the edge of the door
    snap: {
      w: [
        [
          1,
          {
            root: [0, -18, 0],
            'root@': [0, 0, -0.08],
            armR: [-10, -40, 0],
            foreR: [0, -26, 0],
            clawR: [-10, 0, 0],
            nipR: [0, 46, 0],
            door: [0, 10, 0],
          },
        ],
      ],
      h: [
        [
          0.07,
          {
            root: [0, 34, 0],
            'root@': [0, 0, 0.22],
            armR: [0, 34, 0],
            foreR: [0, 26, 0],
            nipR: [0, 40, 0],
            door: [0, 20, 0],
            armL: [0, 30, 0],
          },
          'lin',
        ],
        [
          0.12,
          {
            root: [0, 34, 0],
            'root@': [0, 0, 0.22],
            armR: [0, 34, 0],
            foreR: [0, 26, 0],
            nipR: [0, -12, 0],
            armL: [0, 30, 0],
          },
          'lin',
        ],
        [0.6, guardUp],
      ],
    },
    // lifts the whole door over its head and drops it on you, flat
    doorslam: {
      w: [
        [
          0.5,
          {
            root: [-14, 0, 0],
            armL: [-60, 0, 0],
            foreL: [-30, 0, 0],
            door: [30, 0, 0],
            armR: [20, 0, 0],
          },
        ],
        [
          1,
          {
            root: [-26, 0, 0],
            'root@': [0, 0.08, -0.1],
            armL: [-96, 0, 0],
            foreL: [-34, 0, 0],
            door: [40, 0, 0],
            armR: [30, 0, 0],
            eyeL: [-20, 0, 0],
            eyeR: [-20, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [16, 0, 0],
            'root@': [0, -0.14, 0.2],
            armL: [16, 0, 0],
            foreL: [18, 0, 0],
            door: [52, 0, 0],
            'door@': [0, -0.1, 0.1],
            armR: [0, 0, 0],
          },
          'in',
        ],
        [
          0.8,
          {
            root: [12, 0, 0],
            'root@': [0, -0.1, 0.16],
            armL: [16, 0, 0],
            foreL: [18, 0, 0],
            door: [52, 0, 0],
            'door@': [0, -0.1, 0.1],
          },
        ],
        [1.2, guardUp],
      ],
    },
  },
  die: [
    [0.35, { 'root@': [0, 0.3, 0], root: [-60, 0, 0] }],
    [
      0.7,
      {
        'root@': [0, 0.62, 0.3],
        root: [-176, 0, 0],
        armL: [30, 60, 0],
        door: [-20, 50, 0],
        'footAL@': [-0.2, 0.9, 0],
        'footAR@': [0.2, 0.9, 0],
        'footBL@': [-0.2, 0.95, 0],
        'footBR@': [0.2, 0.95, 0],
        'footCL@': [-0.2, 0.9, 0],
        'footCR@': [0.2, 0.9, 0],
      },
      'in',
    ],
  ],
};

const prayer = {
  armL: [-18, 0, 0],
  armR: [-18, 0, 0],
  foreL: [-34, 0, 0],
  foreR: [-34, 0, 0],
  bladeL: [30, 0, 0],
  bladeR: [30, 0, 0],
};
export const MANTIS = {
  view: 2.6,
  s: 1.05,
  stride: 0.9,
  lift: 0.16,
  legs: [arch('AL', 0, 1), arch('AR', 0.5, -1), arch('BL', 0.5, 1), arch('BR', 0, -1)],
  lag: {
    ab: [8, 0.4, 0.8, 1, 0.6],
    ab2: [7, 0.35, 1.2, 1.4, 0.8],
    antL: [12, 0.3, 2, 2, 1],
    antR: [12, 0.3, 2, 2, 1],
  },
  idle(t, add) {
    // sways like something growing. The head does not sway with it
    const s = sn(t * 1.6);
    add({
      ...prayer,
      'root@': [s * 0.07, sn(t * 3.2) * 0.02, 0],
      root: [0, 0, s * 5],
      chest: [4, 0, s * 3],
      head: [-4, Math.round(sn(t * 0.6) * 1.4) * 34, -s * 8],
      ab: [6 + sn(t * 2) * 3, 0, 0],
      antL: [sn(t * 4) * 10, 0, 0],
      antR: [sn(t * 4.6) * 10, 0, 0],
    });
  },
  walk(g, add) {
    // three steps and a stop, three steps and a stop
    const j = sn(g * TAU * 2);
    add({
      ...prayer,
      root: [8, 0, j * 3],
      chest: [10 + j * 4, 0, 0],
      head: [-14, 0, 0],
      'root@': [0, Math.abs(j) * 0.03, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.24, 0],
        chest: [34, 0, sn(t * 4) * 8],
        head: [30, 0, sn(t * 4) * 20],
        armL: [30, 0, 10],
        armR: [30, 0, -10],
        foreL: [30, 0, 0],
        foreR: [30, 0, 0],
        wingL: [20, 20, 0],
        wingR: [20, -20, 0],
      }),
  },
  clips: {
    // both scythes open wide, and close on the same place
    cross: {
      w: [
        [
          0.6,
          {
            chest: [-24, 0, 0],
            'root@': [0, 0.06, -0.12],
            armL: [-50, 50, 0],
            armR: [-50, -50, 0],
            foreL: [10, 0, 0],
            foreR: [10, 0, 0],
            bladeL: [70, 0, 0],
            bladeR: [70, 0, 0],
            head: [16, 0, 0],
            wingL: [36, 34, 0],
            wingR: [36, -34, 0],
          },
        ],
        [
          1,
          {
            chest: [-32, 0, 0],
            'root@': [0, 0.1, -0.18],
            armL: [-60, 64, 0],
            armR: [-60, -64, 0],
            foreL: [16, 0, 0],
            foreR: [16, 0, 0],
            bladeL: [96, 0, 0],
            bladeR: [96, 0, 0],
            head: [22, 0, 0],
            wingL: [46, 44, 0],
            wingR: [46, -44, 0],
          },
        ],
      ],
      h: [
        [
          0.06,
          {
            chest: [22, 0, 0],
            'root@': [0, -0.08, 0.34],
            armL: [-46, -34, 0],
            armR: [-46, 34, 0],
            foreL: [30, 0, 0],
            foreR: [30, 0, 0],
            bladeL: [120, 0, 0],
            bladeR: [120, 0, 0],
            head: [-14, 0, 0],
          },
          'lin',
        ],
        [0.6, prayer],
      ],
    },
    // folds flat to the ground, trembles, and is past you
    flash: {
      w: [
        [
          0.5,
          {
            'root@': [0, -0.4, -0.16],
            root: [6, 0, 0],
            chest: [40, 0, 0],
            head: [-40, 0, 0],
            ...prayer,
            ab: [-20, 0, 0],
          },
        ],
        [
          0.9,
          {
            'root@': [0, -0.44, -0.24],
            root: [6, 0, 0],
            chest: [46, 0, 0],
            head: [-46, 0, 0],
            armL: [10, 30, 0],
            armR: [10, -30, 0],
            foreL: [-20, 0, 0],
            foreR: [-20, 0, 0],
            bladeL: [60, 0, 0],
            bladeR: [60, 0, 0],
            ab: [-26, 0, 0],
          },
        ],
        [
          1,
          {
            'root@': [0.01, -0.45, -0.26],
            chest: [46, 0, 0],
            head: [-46, 0, 0],
            armL: [16, 34, 0],
            armR: [16, -34, 0],
            bladeL: [60, 0, 0],
            bladeR: [60, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.05,
          {
            'root@': [0, -0.2, 0.3],
            root: [12, 0, 0],
            chest: [40, 0, 0],
            head: [-40, 0, 0],
            armL: [-60, -20, 0],
            armR: [-60, 60, 0],
            foreL: [20, 0, 0],
            foreR: [20, 0, 0],
            bladeL: [130, 0, 0],
            bladeR: [130, 0, 0],
            wingL: [30, 50, 0],
            wingR: [30, -50, 0],
          },
          'lin',
        ],
        [0.35, { chest: [10, 0, 0], armR: [-20, 60, 0], bladeR: [120, 0, 0] }],
        [0.8, prayer],
      ],
    },
  },
  die: [
    [0.3, { 'root@': [0, -0.3, 0], chest: [-30, 0, 20], ...prayer }],
    [
      0.8,
      {
        root: [0, 0, 88],
        'root@': [0.4, 0.14, 0],
        chest: [30, 0, 0],
        'footAL@': [-0.5, 0.4, -0.2],
        'footBL@': [-0.5, 0.4, 0.2],
        'footAR@': [0.3, 0.7, 0],
        'footBR@': [0.3, 0.7, 0],
      },
      'in',
    ],
  ],
};

const eight = ['A', 'B', 'C', 'D'].flatMap((n, i) => [
  arch(n + 'L', i % 2 ? 0.5 : 0, 1),
  arch(n + 'R', i % 2 ? 0 : 0.5, -1),
]);
export const SPIDER = {
  view: 2,
  stride: 0.75,
  lift: 0.2,
  duty: 0.55,
  legs: eight,
  lag: { ab: [11, 0.25, 1.5, 1.5, 1] },
  idle(t, add) {
    // lifts one foot, thinks, puts it down somewhere else
    const k = Math.floor(t * 0.9) % 8,
      u = (t * 0.9) % 1,
      n = 'ABCD'[k >> 1] + 'LR'[k & 1];
    add({
      'root@': [0, sn(t * 2.2) * 0.04, 0],
      ab: [sn(t * 2.2) * 5, 0, 0],
      ['foot' + n + '@']: [0, sn(Math.min(1, u * 2) * Math.PI) * 0.22, 0],
      fangL: [0, 0, sn(t * 7) * 6],
      fangR: [0, 0, -sn(t * 7) * 6],
    });
  },
  walk(g, add) {
    add({
      'root@': [0, 0.05 + sn(g * TAU * 2) * 0.03, 0],
      root: [-4, sn(g * TAU) * 5, 0],
      ab: [8, 0, 0],
    });
  },
  moods: {
    stun: (t, add) => add({ 'root@': [0, -0.28, 0], root: [0, 0, sn(t * 6) * 8], ab: [-10, 0, 0] }),
  },
  clips: {
    // turns its back on you, which is worse
    web: {
      w: [
        [0.5, { root: [0, 180, 0], ab: [10, 0, 0] }],
        [1, { root: [-10, 180, 0], 'root@': [0, 0.1, 0], ab: [44, 0, 0], 'ab*': 1.16 }],
      ],
      h: [
        [0.07, { root: [14, 180, 0], 'root@': [0, 0.14, 0], ab: [70, 0, 0], 'ab*': 0.82 }, 'lin'],
        [0.35, { root: [0, 180, 0], ab: [40, 0, 0] }],
        [0.8, { root: [0, 360, 0] }],
        [0.81, { root: [0, 360, 0] }],
      ],
    },
    // rears on the back four and comes down with the front two
    skewer: {
      w: [
        [
          1,
          {
            root: [-46, 0, 0],
            'root@': [0, 0.18, -0.2],
            'footAL@': [-0.1, 1.15, -0.1],
            'footAR@': [0.1, 1.15, -0.1],
            'footBL@': [0, 0.6, 0.1],
            'footBR@': [0, 0.6, 0.1],
            fangL: [30, 0, 0],
            fangR: [30, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.07,
          {
            root: [18, 0, 0],
            'root@': [0, -0.1, 0.4],
            'footAL@': [-0.28, 0, 0.62],
            'footAR@': [0.28, 0, 0.62],
          },
          'in',
        ],
        [
          0.35,
          {
            root: [12, 0, 0],
            'root@': [0, -0.06, 0.3],
            'footAL@': [-0.28, 0, 0.62],
            'footAR@': [0.28, 0, 0.62],
          },
        ],
        [0.65, {}],
      ],
    },
  },
  die: [
    [0.3, { 'root@': [0, 0.3, 0], root: [0, 0, 100] }],
    [
      0.7,
      {
        'root@': [0, 0.75, 0],
        root: [0, 0, 180],
        ...Object.fromEntries(eight.map((l, i) => [l.foot + '@', [i % 2 ? 0.55 : -0.55, 0.95, 0]])),
      },
      'in',
    ],
  ],
};

const pair = [
  { up: 'legL', lo: 'shinL', foot: 'footL', off: 0 },
  { up: 'legR', lo: 'shinR', foot: 'footR', off: 0.5 },
];
const curl = { 'legL*': 0.05, 'legR*': 0.05, 'leafL*': 0.4, 'leafR*': 0.4, 'root@': [0, -0.12, 0] };
export const THISTLE = {
  view: 1.7,
  s: 1.1,
  stride: 0.42,
  lift: 0.12,
  legs: pair,
  lag: { tuft: [13, 0.2, 2, 2, 1], leafL: [12, 0.25, 0, 2, 0], leafR: [12, 0.25, 0, 2, 0] },
  idle(t, add) {
    const h = Math.max(0, sn(t * 5)) ** 2;
    add({
      'root@': [0, h * 0.1, 0],
      'root*': 1 + sn(t * 5 - 1.2) * 0.05,
      'footL@': [0, h * 0.1, 0],
      'footR@': [0, h * 0.1, 0],
      leafL: [0, 0, h * 40],
      leafR: [0, 0, -h * 40],
      root: [0, sn(t * 1.1) * 20, 0],
    });
  },
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [0, Math.abs(sn(a)) * 0.07, 0],
      root: [8, 0, sn(a) * 12],
      leafL: [0, 0, 30 + sn(a * 2) * 30],
      leafR: [0, 0, -30 - sn(a * 2) * 30],
    });
  },
  after(f, dt, c) {
    // rolled up, it really does roll
    const on = ['troll', 'duelRush'].includes(c.an) && ['charge', 'xact'].includes(c.st);
    f.spin = on ? (f.spin || 0) + dt * 17 : 0;
    if (on || f.spin) f.B.hips.o.rotation.x += f.spin;
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.14, 0],
        root: [-50, 0, sn(t * 6) * 14],
        'footL@': [0.06, 0.3, 0.3],
        'footR@': [-0.06, 0.3, 0.3],
        leafL: [0, 0, 50],
        leafR: [0, 0, -50],
      }),
  },
  clips: {
    roll: {
      w: [
        [0.4, { 'root*': 0.8, leafL: [0, -60, 0], leafR: [0, 60, 0] }],
        [0.7, { ...curl, 'root*': 0.9, root: [-60, 0, 0] }],
        [1, { ...curl, root: [-150, 0, 0], 'root@': [0, -0.08, -0.12] }],
      ],
      h: [
        [0.05, { ...curl }],
        [2, { ...curl }],
      ],
    },
    // all its needles at once
    prick: {
      w: [[1, { 'root*': 0.72, leafL: [0, -70, 0], leafR: [0, 70, 0] }]],
      h: [
        [
          0.06,
          {
            'hips*': 1.42,
            'root@': [0, 0.1, 0],
            leafL: [0, 0, 70],
            leafR: [0, 0, -70],
            'tuft*': 1.4,
          },
          'lin',
        ],
        [0.2, { 'hips*': 1.36, 'root@': [0, 0.06, 0], leafL: [0, 0, 70], leafR: [0, 0, -70] }],
        [0.5, {}],
      ],
    },
  },
  burst: 1,
};
export const GOURD = {
  view: 1.9,
  stride: 0.4,
  lift: 0.1,
  legs: pair,
  lag: { top: [12, 0.2, 2, 2, 1], vineL: [9, 0.2, 2, 2, 1], vineR: [9, 0.2, 2, 2, 1] },
  idle(t, add) {
    add({
      'root*': 1 + Math.abs(sn(t * 4)) * 0.05,
      root: [0, 0, sn(t * 4) * 6],
      vineL: [0, 0, sn(t * 4) * 16],
      vineR: [0, 0, sn(t * 4) * 16],
    });
  },
  // it does not walk so much as fall forward and be surprised
  walk(g, add) {
    const a = g * TAU;
    add({
      root: [16 + cs(a * 2) * 6, 0, sn(a) * 16],
      'root@': [0, Math.abs(sn(a)) * 0.06, 0],
      vineL: [-60, 0, 20],
      vineR: [-60, 0, -20],
    });
  },
  moods: { stun: (t, add) => add({ 'root@': [0, -0.1, 0], root: [0, 0, 70 + sn(t * 5) * 10] }) },
  clips: {
    swell: {
      w: [
        [0.3, { 'hips*': 1.12, vineL: [0, 0, 40], vineR: [0, 0, -40] }],
        [0.5, { 'hips*': 1.05 }],
        [0.7, { 'hips*': 1.36, 'root@': [0, 0.06, 0], vineL: [0, 0, 70], vineR: [0, 0, -70] }],
        [0.8, { 'hips*': 1.26 }],
        [
          1,
          {
            'hips*': 1.75,
            'root@': [0, 0.16, 0],
            vineL: [0, 0, 90],
            vineR: [0, 0, -90],
            top: [-20, 0, 0],
          },
        ],
      ],
      h: [[0.05, { 'hips*': 2 }]],
    },
  },
  burst: 1,
};
