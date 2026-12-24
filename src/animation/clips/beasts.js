// How the animals move. Same format as clips/bajie.js. Four feet, but no two walks alike: the toad sits and springs, the hound
// lopes, the boar trots nose down, the bear rolls its shoulders, the tortoise moves one foot at a time.
import { V } from '../../core/core.js';
const sn = Math.sin,
  cs = Math.cos,
  TAU = Math.PI * 2,
  back = V(0, 0, -1),
  four = (a, b, c, d, bh = back) => [
    { up: 'legAL', lo: 'shinAL', foot: 'footAL', off: a, hint: back },
    { up: 'legAR', lo: 'shinAR', foot: 'footAR', off: b, hint: back },
    { up: 'legBL', lo: 'shinBL', foot: 'footBL', off: c, hint: bh },
    { up: 'legBR', lo: 'shinBR', foot: 'footBR', off: d, hint: bh },
  ],
  all = (v, o = {}) => ({ 'footAL@': v, 'footAR@': v, 'footBL@': v, 'footBR@': v, ...o }),
  fwd = V(0, 0, 1);

export const TOAD = {
  view: 1.9,
  s: 1.15,
  stride: 1.5,
  lift: 0.02,
  roll: 0,
  legs: four(0, 0, 0, 0, V(0.3, 0.6, 1)),
  lag: { sac: [12, 0.25, 1, 1, 0] },
  idle(t, add) {
    // the throat keeps time; the eyes go one after the other
    const b = sn(t * 3.4);
    add({
      'sac*': 1 + Math.max(0, b) * 0.55,
      'root*': 1 + sn(t * 1.7) * 0.02,
      head: [-4 + sn(t * 0.8) * 4, sn(t * 0.5) * 12, 0],
      'eyeL*': sn(t * 1.3) > 0.96 ? 0.6 : 1,
      'eyeR*': sn(t * 1.3 - 0.5) > 0.96 ? 0.6 : 1,
      'tongue*': 0.01,
    });
  },
  // sit, spring, land, sit
  walk(g, add) {
    const u = (g * 1.4) % 1,
      a = u < 0.55 ? sn((u / 0.55) * Math.PI) : 0,
      y = a * 0.42,
      l = u < 0.55 ? 1 : 0;
    add({
      'root@': [0, y - (l ? 0 : 0.08), 0],
      root: [l ? -24 + (u / 0.55) * 46 : 0, 0, 0],
      'root*': l ? 1.06 : 0.92,
      'footAL@': [0, y * 1.1, l * 0.12],
      'footAR@': [0, y * 1.1, l * 0.12],
      'footBL@': [0, y * 0.9, -a * 0.35],
      'footBR@': [0, y * 0.9, -a * 0.35],
      footBL: [a * 50, 0, 0],
      footBR: [a * 50, 0, 0],
      'tongue*': 0.01,
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.1, 0],
        jaw: [22, 0, 0],
        head: [-10, 0, sn(t * 4) * 10],
        'tongue@': [0.1, -0.2, 0.2],
        'root*': 0.9,
      }),
  },
  clips: {
    // the mouth opens, and there is a rope in it
    tongue: {
      w: [
        [
          0.6,
          {
            'root*': 0.88,
            'root@': [0, -0.04, -0.14],
            head: [-20, 0, 0],
            jaw: [8, 0, 0],
            'sac*': 1.5,
            'tongue*': 0.4,
          },
        ],
        [
          1,
          {
            'root*': 0.84,
            'root@': [0, -0.06, -0.2],
            head: [-26, 0, 0],
            jaw: [22, 0, 0],
            'sac*': 1.7,
            'tongue*': 0.7,
          },
        ],
      ],
      h: [
        [
          0.05,
          {
            'root*': 1.1,
            'root@': [0, 0.02, 0.2],
            head: [-14, 0, 0],
            jaw: [44, 0, 0],
            'sac*': 0.8,
            'tongue*': 0.01,
          },
          'lin',
        ],
        [0.4, { head: [-12, 0, 0], jaw: [40, 0, 0], 'tongue*': 0.01 }],
        [
          0.5,
          { 'root*': 1.1, head: [6, 0, 0], jaw: [0, 0, 0], 'sac*': 1.4, 'tongue*': 0.01 },
          'lin',
        ],
        [0.9, { 'tongue*': 0.01 }],
      ],
    },
    hop: {
      w: [
        [0.3, { 'root*': 0.72, 'root@': [0, -0.1, 0], head: [-16, 0, 0], 'tongue*': 0.01 }],
        [0.45, { 'root*': 1.2, root: [-34, 0, 0], ...all([0, 0.1, -0.35]), 'tongue*': 0.01 }],
        [0.8, { root: [10, 0, 0], ...all([0, 0.2, 0]), 'tongue*': 0.01 }],
        [
          1,
          {
            root: [24, 0, 0],
            'root*': 1.1,
            'footAL@': [0.08, 0.1, 0.2],
            'footAR@': [-0.08, 0.1, 0.2],
            'tongue*': 0.01,
          },
        ],
      ],
      h: [
        [0.06, { 'root*': 0.62, 'root@': [0, -0.12, 0], jaw: [14, 0, 0], 'tongue*': 0.01 }],
        [0.4, { 'tongue*': 0.01 }],
      ],
    },
  },
  burst: 1,
};

export const HOUND = {
  view: 2,
  s: 1.1,
  stride: 1.5,
  duty: 0.46,
  lift: 0.2,
  legs: four(0, 0.16, 0.55, 0.7),
  lag: {
    t1: [9, 0.3, 1, 1.6, 1.6],
    t2: [8, 0.25, 1.5, 2.2, 2.2],
    earL: [16, 0.3, 1.5, 1, 0],
    earR: [16, 0.3, 1.5, 1, 0],
  },
  idle(t, add) {
    // head low, never quite still: it is counting your steps
    add({
      neck: [26 + sn(t * 1.1) * 4, sn(t * 0.7) * 20, 0],
      head: [-16, sn(t * 0.7) * 10, 0],
      chest: [sn(t * 2.6) * 1.5, 0, 0],
      t1: [-10, sn(t * 3) * 14, 0],
      t2: [0, sn(t * 3 - 0.8) * 20, 0],
      jaw: [6 + sn(t * 5.2) * 5, 0, 0],
    });
  },
  // a gallop: the back folds and opens
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [0, sn(a) * 0.08 + 0.03, 0],
      root: [cs(a) * 7, 0, 0],
      hips: [-cs(a) * 9, 0, 0],
      chest: [cs(a) * 12, 0, 0],
      neck: [10 - cs(a) * 8, 0, 0],
      head: [-10, 0, 0],
      jaw: [12, 0, 0],
      t1: [24, 0, 0],
      t2: [10, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.24, 0],
        root: [0, 0, 10],
        neck: [50, 0, sn(t * 3) * 14],
        head: [10, 0, 0],
        ...all([0.02, 0, 0.1]),
      }),
  },
  clips: {
    bite: {
      w: [
        [
          1,
          {
            'root@': [0, -0.08, -0.16],
            root: [-6, 0, 0],
            chest: [-8, 0, 0],
            neck: [-22, 0, 0],
            head: [10, 0, 0],
            jaw: [34, 0, 0],
            earL: [-40, 0, 0],
            earR: [-40, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.05,
          {
            'root@': [0, 0, 0.26],
            root: [6, 0, 0],
            neck: [44, 0, 0],
            head: [-34, 0, 0],
            jaw: [40, 0, 0],
          },
          'lin',
        ],
        [
          0.09,
          { 'root@': [0, 0, 0.26], neck: [44, 0, 0], head: [-30, 0, 0], jaw: [0, 0, 0] },
          'lin',
        ],
        [0.25, { 'root@': [0, 0, 0.1], neck: [40, 0, 30], head: [-30, 30, 0] }],
        [0.35, { neck: [40, 0, -30], head: [-30, -30, 0] }],
        [0.55, {}],
      ],
    },
    // runs past you and leaves the ground burning behind it
    trail: {
      w: [
        [
          0.6,
          {
            'root@': [0, -0.16, -0.2],
            root: [8, 0, 0],
            neck: [40, 0, 0],
            head: [-34, 0, 0],
            jaw: [10, 0, 0],
            t1: [-50, 0, 0],
            't2*': 1.6,
          },
        ],
        [
          1,
          {
            'root@': [0, -0.2, -0.28],
            root: [10, 0, 0],
            neck: [46, 0, 0],
            head: [-40, 0, 0],
            jaw: [18, 0, 0],
            t1: [-60, 0, 0],
            't2*': 2.1,
          },
        ],
      ],
      h: [
        [
          0.05,
          {
            'root@': [0, 0, 0.1],
            neck: [30, 0, 0],
            head: [-24, 0, 0],
            jaw: [26, 0, 0],
            't2*': 2.4,
          },
        ],
        [1, { neck: [30, 0, 0], head: [-24, 0, 0], jaw: [26, 0, 0], 't2*': 2.2 }],
      ],
    },
  },
  die: [
    [0.3, { 'root@': [0, -0.3, 0.1], neck: [40, 0, 0] }],
    [
      0.7,
      {
        root: [0, 0, 86],
        'root@': [0.45, 0.12, 0],
        neck: [30, 0, 0],
        ...all([-0.35, 0.12, 0]),
        't2*': 0.1,
      },
      'in',
    ],
  ],
};

export const BOAR = {
  view: 2.2,
  s: 1.15,
  stride: 0.95,
  lift: 0.12,
  legs: four(0, 0.5, 0.5, 0),
  jolt: 0.6,
  lag: {
    mane: [16, 0.3, 0.6, 0.8, 0],
    lance: [10, 0.2, 1.2, 1.4, 0.6],
    earL: [14, 0.25, 1, 1, 0],
    earR: [14, 0.25, 1, 1, 0],
    tail: [16, 0.2, 2, 2, 1],
  },
  idle(t, add) {
    // roots at the ground, then looks up at you as if you had said something
    const u = sn(t * 0.6) > 0.1;
    add({
      head: u ? [30 + sn(t * 6) * 5, sn(t * 2) * 12, 0] : [-4, sn(t * 0.9) * 10, 0],
      chest: [u ? 5 : 0, 0, 0],
      jaw: [Math.max(0, sn(t * 6)) * 10, 0, 0],
      tail: [0, sn(t * 8) * 26, 0],
    });
  },
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [0, Math.abs(sn(a)) * 0.05, 0],
      root: [0, 0, sn(a) * 3],
      chest: [3, sn(a) * 5, 0],
      head: [12 + sn(a * 2) * 5, -sn(a) * 5, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.12, 0],
        root: [0, 0, sn(t * 5) * 8],
        head: [24, 0, sn(t * 5 + 1) * 18],
        jaw: [20, 0, 0],
      }),
  },
  clips: {
    // paws the ground twice and goes
    gore: {
      w: [
        [0.25, { 'root@': [0, -0.06, -0.1], head: [30, 0, 0], 'footAL@': [0, 0.16, 0.2] }],
        [0.42, { 'root@': [0, -0.06, -0.12], head: [34, 0, 0], 'footAL@': [0, 0, -0.26] }],
        [0.58, { 'root@': [0, -0.08, -0.12], head: [34, 0, 0], 'footAL@': [0, 0.16, 0.2] }],
        [0.78, { 'root@': [0, -0.08, -0.16], head: [38, 0, 0], 'footAL@': [0, 0, -0.26] }],
        [1, { 'root@': [0, -0.14, -0.26], root: [6, 0, 0], head: [40, 0, 0], chest: [6, 0, 0] }],
      ],
      h: [
        [0.06, { root: [6, 0, 0], head: [34, 0, 0], jaw: [8, 0, 0] }],
        [2, { root: [6, 0, 0], head: [34, 0, 0] }],
      ],
      ev: [
        [0.4, 'scrape'],
        [0.76, 'scrape'],
      ],
    },
    // gets the tusks under you and throws its whole neck up
    toss: {
      w: [
        [
          1,
          {
            'root@': [0, -0.14, -0.1],
            root: [8, 0, 0],
            chest: [10, 0, 0],
            head: [52, 0, 0],
            'footAL@': [0.06, 0, 0.12],
            'footAR@': [-0.06, 0, 0.12],
          },
        ],
      ],
      h: [
        [
          0.07,
          {
            'root@': [0, 0.08, 0.24],
            root: [-24, 0, 0],
            chest: [-14, 0, 0],
            head: [-58, 0, 0],
            jaw: [16, 0, 0],
            'footAL@': [0, 0.24, 0.2],
            'footAR@': [0, 0.24, 0.2],
          },
          'lin',
        ],
        [
          0.35,
          {
            root: [-14, 0, 0],
            head: [-40, 20, 0],
            'footAL@': [0, 0.12, 0.2],
            'footAR@': [0, 0.12, 0.2],
          },
        ],
        [0.7, {}],
      ],
    },
  },
  die: [
    [0.3, { 'root@': [0, -0.2, 0.2], head: [40, 0, 0], root: [10, 0, 0] }],
    [0.7, { root: [0, 0, -88], 'root@': [-0.55, 0.3, 0.2], ...all([0.4, 0.3, 0]) }, 'in'],
  ],
};

export const BEAR = {
  view: 3.1,
  s: 1.05,
  stride: 1.5,
  duty: 0.68,
  lift: 0.18,
  legs: four(0.25, 0.75, 0, 0.5),
  jolt: 0.3,
  lag: { pack: [10, 0.25, 0.5, 0.6, 0.3] },
  idle(t, add) {
    add({
      'root*': 1 + sn(t * 1.2) * 0.015,
      chest: [sn(t * 1.2) * 1.5, sn(t * 0.4) * 5, 0],
      head: [10 + sn(t * 0.5) * 8, sn(t * 0.45) * 26, sn(t * 0.3) * 6],
      jaw: [3, 0, 0],
      pack: [sn(t * 1.2 - 0.5) * 2, 0, 0],
    });
  },
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [sn(a) * 0.05, 0, 0],
      root: [0, 0, sn(a) * 4],
      chest: [4, sn(a) * 7, -sn(a) * 5],
      hips: [0, -sn(a) * 5, sn(a) * 4],
      head: [8 + sn(a * 2) * 5, -sn(a) * 8, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.24, 0],
        head: [40, 0, sn(t * 2.4) * 14],
        chest: [12, 0, 0],
        jaw: [16, 0, 0],
      }),
  },
  clips: {
    // up on its hind legs, one paw and then the other
    swat1: {
      w: [
        [
          1,
          {
            root: [-62, 0, 0],
            'root@': [0, 0.36, -0.6],
            head: [54, 0, 0],
            jaw: [26, 0, 0],
            legAR: [0, 0, 0],
            'footAR@': [-0.5, 2.0, -0.8],
            'footAL@': [0, 1.2, -0.5],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [-48, 34, 0],
            'root@': [0, 0.26, -0.4],
            head: [46, -10, 0],
            jaw: [30, 0, 0],
            'footAR@': [0.7, 1.0, 0.5],
            'footAL@': [0, 1.3, -0.6],
          },
          'lin',
        ],
        [
          0.4,
          {
            root: [-52, 20, 0],
            'root@': [0, 0.3, -0.5],
            head: [48, 0, 0],
            'footAR@': [0.3, 1.0, 0.1],
            'footAL@': [0.2, 1.4, -0.5],
          },
        ],
      ],
    },
    swat2: {
      w: [
        [
          1,
          {
            root: [-62, -20, 0],
            'root@': [0, 0.36, -0.6],
            head: [54, 14, 0],
            jaw: [30, 0, 0],
            'footAL@': [0.5, 2.0, -0.8],
            'footAR@': [0, 1.1, -0.4],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [-44, -36, 0],
            'root@': [0, 0.22, -0.35],
            head: [44, 10, 0],
            jaw: [32, 0, 0],
            'footAL@': [-0.7, 1.0, 0.5],
            'footAR@': [0, 1.0, -0.4],
          },
          'lin',
        ],
        [
          0.45,
          {
            root: [-20, -10, 0],
            'root@': [0, 0.1, -0.2],
            'footAL@': [-0.2, 0.4, 0.2],
            'footAR@': [0, 0.4, 0],
          },
        ],
        [0.7, {}],
      ],
    },
    // everything it has, straight down
    pound: {
      w: [
        [
          0.6,
          {
            root: [-70, 0, 0],
            'root@': [0, 0.42, -0.7],
            head: [40, 0, 0],
            jaw: [36, 0, 0],
            'footAL@': [0.2, 1.9, -0.9],
            'footAR@': [-0.2, 1.9, -0.9],
          },
        ],
        [
          1,
          {
            root: [-78, 0, 0],
            'root@': [0, 0.5, -0.8],
            head: [30, 0, 0],
            jaw: [44, 0, 0],
            'footAL@': [0.1, 2.3, -1.0],
            'footAR@': [-0.1, 2.3, -1.0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [10, 0, 0],
            'root@': [0, -0.3, 0.2],
            'root*': 0.94,
            head: [-10, 0, 0],
            chest: [8, 0, 0],
            'footAL@': [0.1, 0, 0.3],
            'footAR@': [-0.1, 0, 0.3],
            pack: [16, 0, 0],
          },
          'in',
        ],
        [
          0.6,
          {
            root: [6, 0, 0],
            'root@': [0, -0.2, 0.1],
            head: [6, 0, 0],
            'footAL@': [0.1, 0, 0.3],
            'footAR@': [-0.1, 0, 0.3],
          },
        ],
        [1, {}],
      ],
    },
    // breathes in half the forest, and puts it back
    roar: {
      w: [
        [
          1,
          {
            root: [-10, 0, 0],
            'root@': [0, 0, -0.24],
            'chest*': 1.08,
            head: [-26, 0, 0],
            jaw: [8, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [4, 0, 0],
            'root@': [0, -0.06, 0.2],
            head: [-10, sn(1) * 4, 0],
            jaw: [54, 0, 0],
            'head*': 1.1,
          },
        ],
        [0.8, { root: [4, 0, 0], head: [-8, 0, 0], jaw: [50, 0, 0], 'head*': 1.08 }],
        [1.1, {}],
      ],
    },
  },
  life: 3,
  die: [
    [0.5, { 'root@': [0, -0.4, 0.1], head: [40, 0, 0], chest: [10, 0, 0] }],
    [
      1.1,
      { root: [0, 0, 80], 'root@': [0.9, 0.35, 0], head: [20, 0, 0], ...all([-0.8, 0.4, 0]) },
      'in',
    ],
  ],
};

export const TORTOISE = {
  view: 3.8,
  s: 1,
  stride: 0.9,
  duty: 0.78,
  lift: 0.14,
  roll: 0.1,
  jolt: 0.15,
  legs: four(0, 0.5, 0.75, 0.25, fwd),
  lag: { flag: [6, 0.25, 2, 2, 2], tower: [14, 0.3, 0.4, 0.5, 0.2] },
  idle(t, add) {
    add({
      'root@': [0, sn(t * 0.8) * 0.02, 0],
      head: [sn(t * 0.6) * 8, sn(t * 0.35) * 24, 0],
      'head@': [0, 0, sn(t * 0.5) * 0.06],
      jaw: [Math.max(0, sn(t * 1.7)) * 8, 0, 0],
      tail: [0, sn(t * 1.4) * 16, 0],
      flag: [0, sn(t * 2.4) * 16, 0],
    });
  },
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [sn(a) * 0.07, 0, 0],
      root: [cs(a * 2) * 1.5, 0, sn(a) * 4],
      head: [6, -sn(a) * 10, 0],
      'head@': [0, 0, sn(a * 2) * 0.08],
      tower: [0, 0, -sn(a) * 4],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.3, 0],
        'head@': [0, -0.1, -0.3],
        head: [20, sn(t * 3) * 16, 0],
        tower: [0, 0, sn(t * 4) * 4],
      }),
  },
  clips: {
    // lifts its whole front half and lets it go
    quake: {
      w: [
        [
          0.5,
          {
            root: [-18, 0, 0],
            'root@': [0, 0.3, -0.2],
            head: [-14, 0, 0],
            'footAL@': [0, 0.5, 0],
            'footAR@': [0, 0.5, 0],
            tower: [6, 0, 0],
          },
        ],
        [
          1,
          {
            root: [-28, 0, 0],
            'root@': [0, 0.46, -0.3],
            head: [-20, 0, 0],
            jaw: [20, 0, 0],
            'footAL@': [0, 0.8, 0.1],
            'footAR@': [0, 0.8, 0.1],
            tower: [10, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [6, 0, 0],
            'root@': [0, -0.2, 0.1],
            head: [20, 0, 0],
            tower: [-10, 0, 4],
            'root*': 0.95,
          },
          'in',
        ],
        [0.6, { 'root@': [0, -0.14, 0], head: [10, 0, 0] }],
        [1.1, {}],
      ],
    },
    // everything goes inside, and the hill spins
    shellspin: {
      w: [
        [
          0.6,
          {
            'root@': [0, -0.5, 0],
            'head*': 0.05,
            'tail*': 0.05,
            'legAL*': 0.2,
            'legAR*': 0.2,
            'legBL*': 0.2,
            'legBR*': 0.2,
            'head@': [0, 0, -0.5],
          },
        ],
        [
          1,
          {
            'root@': [0, -0.52, 0],
            root: [0, -60, 0],
            'head*': 0.05,
            'tail*': 0.05,
            'legAL*': 0.2,
            'legAR*': 0.2,
            'legBL*': 0.2,
            'legBR*': 0.2,
            'head@': [0, 0, -0.5],
          },
        ],
      ],
      h: [
        [
          1.9,
          {
            'root@': [0, -0.48, 0],
            root: [0, 1500, 0],
            'head*': 0.05,
            'tail*': 0.05,
            'legAL*': 0.2,
            'legAR*': 0.2,
            'legBL*': 0.2,
            'legBR*': 0.2,
            'head@': [0, 0, -0.5],
          },
          'io',
        ],
        [2.5, { 'root@': [0, -0.2, 0], root: [0, 1440, sn(2) * 4], head: [10, 0, 0] }],
        [2.9, { root: [0, 1440, 0] }],
      ],
    },
    // the watchman in the tower still has a crossbow
    volley: {
      w: [
        [
          1,
          {
            tower: [0, 0, 0],
            'tower*': 1.08,
            head: [16, 0, 0],
            'root@': [0, -0.1, 0],
            flag: [0, 40, 0],
          },
        ],
      ],
      h: [
        [0.06, { tower: [-8, 0, 0], 'tower*': 0.98, 'root@': [0, -0.1, 0] }],
        [0.5, {}],
      ],
    },
  },
  life: 3.4,
  die: [
    [0.8, { 'root@': [0, -0.4, 0], head: [30, 0, 0], jaw: [14, 0, 0], tower: [0, 0, 14] }],
    [
      1.8,
      { 'root@': [0, -0.56, 0], root: [0, 0, 6], head: [36, 20, 10], tower: [10, 0, 50] },
      'in',
    ],
  ],
};
