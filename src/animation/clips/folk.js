// How the two-legged enemies move. Same format as clips/bajie.js. Each has its own way of standing, walking and striking:
// the Gravedigger drags and heaves, the Druid creaks and plants, the Priest glides and swings his light, Old Clay is all
// weight, the Potbelly trots and burns its fingers.
const sn = Math.sin,
  cs = Math.cos,
  TAU = Math.PI * 2,
  two = (o = 0.5) => [
    { up: 'legL', lo: 'shinL', foot: 'footL', off: 0 },
    { up: 'legR', lo: 'shinR', foot: 'footR', off: o },
  ],
  held = (to, r, l, extra = {}) => [
    {
      key: 'gripR',
      up: 'armR',
      lo: 'foreR',
      hand: 'handR',
      to,
      at: r,
      hint: [-0.8, -0.8, -0.5],
      ...extra,
    },
    {
      key: 'gripL',
      up: 'armL',
      lo: 'foreL',
      hand: 'handL',
      to,
      at: l,
      hint: [0.8, -0.8, -0.5],
      ...extra,
    },
  ];

/* ── the Gravedigger ── */
const drag = { shovel: [24, -34, 46], 'shovel@': [-0.32, -0.36, -0.06], gripL: 0 };
export const DIGGER = {
  view: 2.4,
  stride: 1.05,
  lift: 0.12,
  legs: two(),
  grips: held('shovel', [0.42, 0, 0], [-0.12, 0, 0]),
  lag: { hat: [14, 0.3, 0.8, 0.8, 0.4], coat: [7, 0.35, 2.4, 1.5, 1] },
  stand: { chest: [16, 0, 0], head: [-10, 0, 0], 'root@': [0, -0.05, 0] },
  idle(t, add) {
    add({
      ...drag,
      chest: [sn(t * 1.5) * 3, 6, 0],
      head: [6 + sn(t * 0.9) * 5, sn(t * 0.6) * 18, sn(t * 0.45) * 10],
      armL: [-10 + sn(t * 1.5) * 3, 0, 8],
      foreL: [-22, 0, 0],
      root: [0, 0, sn(t * 0.75) * 2],
    });
  },
  // one good leg: long step, short step, the shovel dragging a line behind
  walk(g, add) {
    const a = g * TAU,
      h = Math.max(0, sn(a));
    add({
      ...drag,
      'root@': [0, h * 0.07 - 0.05, 0],
      root: [5, 0, sn(a) * 5 + 2],
      chest: [6 + h * 8, sn(a) * 12, 0],
      head: [-6 - h * 6, -sn(a) * 8, 0],
      armL: [sn(a) * 30, 0, 8],
      foreL: [-26, 0, 0],
      hips: [0, -sn(a) * 10, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.2, 0],
        chest: [30, 0, sn(t * 4) * 8],
        head: [24, 0, sn(t * 4 + 1) * 16],
        shovel: [0, 0, 80],
        'shovel@': [-0.2, -0.25, 0.1],
        gripL: 1,
      }),
  },
  clips: {
    // foot on the blade, heave, and the earth goes in your face
    dirt: {
      w: [
        [
          0.35,
          {
            'root@': [0, -0.1, 0.05],
            chest: [14, -14, 0],
            head: [-6, 10, 0],
            shovel: [-160, 74, 52],
            'shovel@': [0.05, 0.0, 0.05],
            'footL@': [0, 0.22, 0.34],
          },
        ],
        [
          0.6,
          {
            'root@': [0, -0.2, 0.06],
            chest: [24, -10, 0],
            head: [-12, 8, 0],
            shovel: [-160, 74, 64],
            'shovel@': [0.05, -0.08, 0.02],
            'footL@': [0, 0.14, 0.4],
          },
          'in',
        ],
        [
          1,
          {
            'root@': [0, -0.22, -0.1],
            root: [-6, 0, 0],
            chest: [16, -34, 0],
            head: [-10, 30, 0],
            shovel: [-176, 46, 34],
            'shovel@': [-0.1, 0.0, -0.1],
            'footL@': [0, 0, 0.12],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            'root@': [0, 0.03, 0.12],
            chest: [-14, 26, 0],
            head: [0, -20, 0],
            shovel: [-176, 96, -34],
            'shovel@': [0.05, 0.26, 0.1],
            'footL@': [0, 0, 0.2],
          },
          'lin',
        ],
        [0.4, { chest: [-6, 16, 0], shovel: [-176, 96, -30], 'shovel@': [0.05, 0.2, 0.1] }],
        [0.8, drag],
      ],
      ev: [[0.6, 'dig']],
    },
    // the flat of it from right overhead; the edge bites the ground and has to be worked loose
    chop: {
      w: [
        [
          0.5,
          {
            'root@': [0, -0.02, -0.08],
            chest: [-26, -16, 0],
            head: [-4, 14, 0],
            shovel: [0, 90, -112],
            'shovel@': [0, 0.5, -0.24],
            'footL@': [0, 0.16, 0.1],
          },
        ],
        [
          1,
          {
            'root@': [0, 0.03, -0.12],
            root: [-8, 0, 0],
            chest: [-34, -10, 0],
            head: [2, 8, 0],
            shovel: [0, 90, -134],
            'shovel@': [0, 0.58, -0.32],
            'footL@': [0, 0.26, 0.24],
          },
        ],
      ],
      h: [
        [
          0.08,
          {
            'root@': [0, -0.24, 0.22],
            root: [10, 0, 0],
            chest: [34, 0, 0],
            head: [-30, 0, 0],
            shovel: [0, 90, 8],
            'shovel@': [0, 0.12, 0.12],
            'footL@': [0, 0, 0.46],
          },
          'in',
        ],
        [
          0.55,
          {
            'root@': [0, -0.22, 0.12],
            chest: [36, 0, 0],
            head: [-26, 0, 0],
            shovel: [0, 90, 8],
            'shovel@': [0, 0.12, 0.12],
            'footL@': [0, 0, 0.46],
          },
        ],
        [
          0.75,
          {
            'root@': [0, -0.2, -0.05],
            root: [-6, 0, 0],
            chest: [26, 0, 0],
            head: [-20, 0, 0],
            shovel: [0, 90, 4],
            'shovel@': [0, 0.14, 0.2],
            'footL@': [0, 0, 0.46],
          },
        ],
        [1.1, drag],
      ],
    },
  },
  die: [
    [
      0.35,
      {
        'root@': [0, -0.42, 0],
        chest: [26, 0, 10],
        head: [30, 0, 20],
        gripL: 0,
        gripR: 0,
        shovel: [0, 0, 60],
        'shovel@': [-0.5, -0.8, 0.3],
        'footL@': [0, 0, -0.3],
        'footR@': [0, 0, -0.4],
      },
    ],
    [
      0.85,
      {
        root: [78, 0, 6],
        'root@': [0, 0.06, 0.1],
        head: [-10, 40, 0],
        gripL: 0,
        gripR: 0,
        shovel: [0, 0, 60],
        'shovel@': [-0.6, -0.8, -0.3],
        'footL@': [0, 0.03, -0.75],
        'footR@': [0, 0.03, -0.7],
        footL: [70, 0, 0],
        footR: [70, 0, 0],
        armL: [-150, 0, 20],
        armR: [-130, 0, -30],
      },
      'in',
    ],
  ],
};

/* ── the Root Druid ── */
export const DRUID = {
  view: 2.6,
  stride: 0.8,
  lift: 0.1,
  roll: 0.2,
  legs: two(),
  grips: [
    {
      key: 'gripR',
      up: 'armR',
      lo: 'foreR',
      hand: 'handR',
      to: 'staff',
      at: [0, 0.32, 0],
      hint: [-0.9, -0.6, -0.4],
    },
  ],
  lag: { cloak: [6, 0.35, 1.8, 1.4, 1.2], beard: [9, 0.3, 2, 2, 1], bloom: [10, 0.2, 1.5, 1.5, 0] },
  stand: { chest: [20, 0, 0], head: [-14, 0, 0], 'root@': [0, -0.04, 0] },
  idle(t, add) {
    add({
      staff: [-16 + sn(t * 0.8) * 2, 0, sn(t * 0.6) * 2],
      chest: [sn(t * 1.1) * 3, sn(t * 0.5) * 5, 0],
      head: [sn(t * 1.1 - 0.6) * 4, sn(t * 0.45) * 20, sn(t * 0.6) * 6],
      armL: [-24 + sn(t * 0.9) * 6, 0, 10],
      foreL: [-44 + sn(t * 1.3) * 8, -20, 0],
      'bloom*': 1 + sn(t * 2.4) * 0.14,
    });
  },
  // the staff goes first and he pulls himself up to it
  walk(g, add) {
    const a = g * TAU,
      s = (g % 1) * TAU;
    add({
      staff: [-20 + cs(s) * 16, 0, 0],
      'staff@': [0, Math.max(0, sn(s)) * 0.12, cs(s) * 0.14],
      'root@': [0, Math.abs(sn(a)) * 0.03, 0],
      root: [4, 0, sn(a) * 4],
      chest: [6 - cs(s) * 5, sn(a) * 6, 0],
      armL: [sn(a) * 18 - 10, 0, 10],
      foreL: [-34, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        staff: [-12, 0, 6],
        chest: [24, 0, sn(t * 3) * 6],
        head: [28, 0, sn(t * 3 + 1) * 10],
        armL: [-90, 0, 0],
        foreL: [-70, 0, 0],
        'bloom*': 0.4,
      }),
  },
  clips: {
    // the staff goes round once and is driven in: the ground closes round you
    cage: {
      w: [
        [
          0.4,
          {
            staff: [-30, 0, 50],
            'staff@': [0.1, 0.5, 0.1],
            chest: [-24, 20, 0],
            head: [-14, -10, 0],
            armL: [-130, 0, 40],
            foreL: [-30, 0, 0],
            'bloom*': 1.5,
          },
        ],
        [
          0.85,
          {
            staff: [-24, 0, 8],
            'staff@': [0.12, 0.66, 0.1],
            chest: [-30, 0, 0],
            head: [-10, 0, 0],
            armL: [-160, 0, 30],
            foreL: [-20, 0, 0],
            'bloom*': 2,
            'root@': [0, 0.04, 0],
          },
        ],
        [
          1,
          {
            staff: [-30, 0, 0],
            'staff@': [0.12, 0.02, 0.2],
            chest: [12, 0, 0],
            head: [-14, 0, 0],
            armL: [-60, 0, 50],
            foreL: [-30, 0, 0],
            'bloom*': 2.3,
            'root@': [0, -0.14, 0.05],
          },
          'in',
        ],
      ],
      h: [
        [
          0.1,
          {
            staff: [-34, 0, 0],
            'staff@': [0.12, -0.04, 0.2],
            chest: [18, 0, 0],
            armL: [-40, 0, 56],
            'bloom*': 0.7,
            'root@': [0, -0.18, 0.05],
          },
        ],
        [
          0.9,
          {
            staff: [-30, 0, 0],
            'staff@': [0.1, 0, 0.16],
            chest: [10, 0, 0],
            armL: [-50, 0, 40],
            foreL: [-50, 0, 0],
          },
        ],
      ],
      ev: [[1, 'plant']],
    },
    // kneels, and talks something out of the ground: a row of thorns walks at you
    bramble: {
      w: [
        [
          0.5,
          {
            'root@': [0, -0.32, 0.05],
            'footL@': [0, 0, 0.3],
            'footR@': [0, 0.04, -0.3],
            footR: [40, 0, 0],
            chest: [22, 0, 0],
            head: [-24, 0, 0],
            armL: [-50, 0, 6],
            foreL: [-10, 0, 0],
            staff: [-40, 0, 0],
            'staff@': [0.02, 0.3, 0.05],
          },
        ],
        [
          1,
          {
            'root@': [0, -0.36, 0.08],
            'footL@': [0, 0, 0.3],
            'footR@': [0, 0.04, -0.3],
            footR: [40, 0, 0],
            chest: [32, 14, 0],
            head: [-30, -10, 0],
            armL: [-34, 0, 4],
            foreL: [-6, 0, 0],
            staff: [-50, 0, 0],
            'staff@': [0.02, 0.36, 0.05],
            'bloom*': 1.6,
          },
        ],
      ],
      h: [
        [
          0.14,
          {
            'root@': [0, -0.16, 0.05],
            'footL@': [0, 0, 0.3],
            'footR@': [0, 0, -0.24],
            chest: [-10, 0, 0],
            head: [-6, 0, 0],
            armL: [-120, 0, 20],
            foreL: [-20, 0, 0],
            staff: [-40, 0, 0],
            'staff@': [0.02, 0.2, 0.05],
          },
          'out',
        ],
        [0.8, {}],
      ],
    },
    // holds the flower over the others
    mend: {
      w: [
        [
          0.5,
          {
            staff: [-10, 0, 20],
            'staff@': [0.3, 0.6, 0.1],
            chest: [-26, 0, 0],
            head: [-26, 0, 0],
            armL: [-150, 0, -10],
            foreL: [-20, 0, 0],
            'bloom*': 1.8,
          },
        ],
        [
          1,
          {
            staff: [-6, 0, 16],
            'staff@': [0.34, 0.72, 0.1],
            chest: [-30, 0, 0],
            head: [-30, 0, 0],
            armL: [-164, 0, -14],
            foreL: [-14, 0, 0],
            'bloom*': 2.8,
          },
        ],
      ],
      h: [
        [
          0.2,
          {
            staff: [-6, 0, 10],
            'staff@': [0.3, 0.6, 0.12],
            chest: [-20, 0, 0],
            armL: [-120, 0, 50],
            foreL: [-10, 0, 0],
            'bloom*': 0.6,
          },
        ],
        [0.7, {}],
      ],
    },
  },
  // he takes root
  die: [
    [
      0.6,
      {
        'root@': [0, -0.2, 0],
        chest: [-20, 0, 0],
        head: [-30, 0, 0],
        armL: [-160, 0, 40],
        foreL: [-20, 0, 0],
        staff: [0, 0, 0],
        'staff@': [0, 0.1, 0],
      },
    ],
    [
      1.6,
      {
        'root@': [0, -0.72, 0],
        'root*': 1.02,
        chest: [-10, 24, 0],
        head: [-20, 30, 0],
        armL: [-170, 0, 50],
        foreL: [-30, 0, 0],
        staff: [6, 0, 8],
        'staff@': [0, 0, 0],
        'bloom*': 0.1,
      },
    ],
  ],
};

/* ── the Lantern Priest ── */
export const PRIEST = {
  view: 2.8,
  stride: 0.7,
  lift: 0.05,
  roll: 0.1,
  legs: two(),
  lag: {
    robe: [6, 0.4, 1.4, 1.2, 1.4],
    stole: [8, 0.35, 1.6, 1.2, 0.6],
    c1: [8, 0.2, 2, 2, 1],
    c2: [9, 0.16, 2, 2, 1],
    censer: [10, 0.12, 1.6, 1.6, 0.6],
  },
  idle(t, add) {
    // perfectly upright; only the censer keeps time
    add({
      'root@': [0, sn(t * 1.2) * 0.02, 0],
      head: [6, sn(t * 0.4) * 14, 0],
      armR: [-38, 0, -8],
      foreR: [-46, 0, 0],
      armL: [-46, 0, 10],
      foreL: [-84, -34, 0],
      c1: [40 + sn(t * 2.2) * 20, 0, 0],
      c2: [22 + sn(t * 2.2 - 0.5) * 22, 0, 0],
      censer: [18 + sn(t * 2.2 - 1) * 20, 0, 0],
    });
  },
  walk(g, add, f) {
    PRIEST.idle(f.t, add);
    add({ root: [5, 0, 0], robe: [-7, 0, 0], c1: [-14, 0, 0] });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.24, 0],
        chest: [26, 0, 0],
        head: [30, 0, sn(t * 4) * 12],
        armR: [-20, 0, -20],
        armL: [-110, 0, 0],
        foreL: [-60, -20, 0],
      }),
  },
  clips: {
    // swings the censer in two full circles and lets the fire go out along them
    halo: {
      w: [
        [
          0.3,
          {
            armR: [-70, 0, -50],
            foreR: [-10, 0, 0],
            c1: [0, 0, -50],
            c2: [0, 0, -20],
            chest: [0, -20, 0],
            armL: [-30, 0, 40],
            foreL: [-20, 0, 0],
          },
        ],
        [
          0.65,
          {
            root: [0, 360, 0],
            armR: [-80, 0, -84],
            foreR: [0, 0, 0],
            c1: [0, 0, -14],
            c2: [0, 0, -4],
            armL: [-20, 0, 70],
            foreL: [-10, 0, 0],
            robe: [0, -20, 0],
          },
          'in',
        ],
        [
          1,
          {
            root: [0, 1080, 0],
            armR: [-84, 0, -88],
            foreR: [0, 0, 0],
            c1: [0, 0, -6],
            c2: [0, 0, 0],
            armL: [-10, 0, 84],
            foreL: [-6, 0, 0],
            robe: [0, -30, 0],
          },
          'lin',
        ],
      ],
      h: [
        [
          0.1,
          { root: [0, 1200, 0], armR: [-84, 0, -80], foreR: [0, 0, 0], armL: [-10, 0, 84] },
          'lin',
        ],
        [0.6, { root: [0, 1440, 0], armR: [-40, 0, -20], foreR: [-30, 0, 0] }, 'out'],
        [1, { root: [0, 1440, 0] }],
      ],
    },
    // takes the flame out of his own hood and sets it in the air
    orbs: {
      w: [
        [
          0.45,
          {
            chest: [-8, 0, 0],
            head: [16, 0, 0],
            armL: [-128, -26, 0],
            foreL: [-96, -10, 0],
            armR: [-60, 0, -20],
            foreR: [-60, 0, 0],
          },
        ],
        [
          1,
          {
            chest: [-16, 24, 0],
            head: [-6, -16, 0],
            armL: [-150, 30, 30],
            foreL: [-40, 0, 0],
            armR: [-60, 0, -20],
            foreR: [-60, 0, 0],
            'root@': [0, 0.03, -0.06],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            chest: [16, -20, 0],
            head: [-6, 12, 0],
            armL: [-84, -10, 0],
            foreL: [-4, 0, 0],
            armR: [-20, 0, -30],
            foreR: [-20, 0, 0],
            'root@': [0, -0.05, 0.12],
          },
          'lin',
        ],
        [0.7, {}],
      ],
    },
    // sets the censer down hard: a pillar comes up where you stand
    pyre: {
      w: [
        [
          0.5,
          {
            armR: [-160, 0, -10],
            foreR: [-20, 0, 0],
            armL: [-160, 0, 10],
            foreL: [-20, 0, 0],
            head: [-26, 0, 0],
            chest: [-14, 0, 0],
          },
        ],
        [
          1,
          {
            armR: [-172, 0, -6],
            foreR: [-10, 0, 0],
            armL: [-172, 0, 6],
            foreL: [-10, 0, 0],
            head: [-30, 0, 0],
            chest: [-20, 0, 0],
            'root@': [0, 0.05, 0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            armR: [-50, 0, -4],
            foreR: [-6, 0, 0],
            armL: [-60, 0, 30],
            foreL: [-10, 0, 0],
            head: [0, 0, 0],
            chest: [34, 0, 0],
            'root@': [0, -0.2, 0.1],
          },
          'in',
        ],
        [0.9, {}],
      ],
    },
  },
  die: [
    [
      0.5,
      {
        'root@': [0, -0.4, 0],
        chest: [30, 0, 0],
        head: [40, 0, 0],
        armL: [-10, 0, 10],
        armR: [-10, 0, -10],
      },
    ],
    [1.2, { 'root@': [0, -0.78, 0], 'root*': 0.72, chest: [54, 0, 0], head: [60, 0, 0] }, 'in'],
  ],
};

/* ── Old Clay ── */
export const CLAY = {
  view: 3,
  s: 1.05,
  stride: 1.3,
  duty: 0.7,
  lift: 0.2,
  roll: 0.25,
  jolt: 0.4,
  legs: two(),
  lag: { lid: [16, 0.25, 1, 1, 0] },
  stand: {
    armR: [-6, 0, -8],
    armL: [-6, 0, 8],
    foreR: [-16, 0, 0],
    foreL: [-22, 0, 0],
    footL: [0, 10, 0],
    footR: [0, -10, 0],
  },
  idle(t, add) {
    add({
      chest: [4 + sn(t * 1.1) * 2, sn(t * 0.4) * 6, sn(t * 0.55) * 3],
      head: [2, sn(t * 0.5) * 26, 0],
      lid: [0, 0, sn(t * 6) * Math.max(0, sn(t * 0.7)) * 7],
      armR: [0, 0, sn(t * 0.55) * 4],
    });
  },
  // it does not swing its arms so much as get dragged round by them
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [sn(a) * 0.08, Math.abs(cs(a)) * 0.09 - 0.05, 0],
      root: [5, 0, sn(a) * 7],
      hips: [0, sn(a) * 8, 0],
      chest: [6, -sn(a) * 16, -sn(a) * 6],
      armR: [-sn(a) * 30, 0, -6],
      armL: [sn(a) * 24, 0, 6],
      head: [0, sn(a) * 10, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.24, 0],
        chest: [34, 0, sn(t * 2.4) * 6],
        head: [30, 0, 0],
        armR: [-20, 0, 0],
        armL: [-20, 0, 0],
        'lid@': [0, 0.05 + 0.05 * Math.abs(sn(t * 8)), 0],
      }),
  },
  clips: {
    // unscrews its own great fist and throws it. It comes back
    fist: {
      w: [
        [
          0.4,
          {
            chest: [-6, -40, 0],
            root: [-4, 0, 0],
            armR: [20, -20, -30],
            foreR: [-80, 0, 0],
            armL: [-60, -40, 0],
            foreL: [-60, -30, 0],
            head: [0, 34, 0],
          },
        ],
        [
          0.8,
          {
            chest: [-10, -64, 0],
            root: [-8, -10, 0],
            'root@': [0, -0.1, -0.12],
            armR: [44, -20, -40],
            foreR: [-96, 0, 0],
            fistR: [0, 340, 0],
            armL: [-80, 0, 30],
            foreL: [-20, 0, 0],
            head: [0, 58, 0],
            'footL@': [0, 0.2, 0.2],
          },
        ],
        [
          1,
          {
            chest: [-8, -70, 0],
            root: [-8, -10, 0],
            'root@': [0, -0.12, -0.16],
            armR: [50, -20, -40],
            foreR: [-100, 0, 0],
            fistR: [0, 720, 0],
            armL: [-84, 0, 34],
            foreL: [-16, 0, 0],
            head: [0, 62, 0],
            'footL@': [0, 0.24, 0.3],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            chest: [14, 46, 0],
            root: [10, 10, 0],
            'root@': [0, -0.12, 0.24],
            armR: [-92, 0, 0],
            foreR: [0, 0, 0],
            fistR: [0, 720, 0],
            'fistR*': 0.001,
            armL: [30, 0, 30],
            head: [0, -40, 0],
            'footL@': [0, 0, 0.5],
          },
          'lin',
        ],
        [
          0.7,
          {
            chest: [6, 34, 0],
            armR: [-86, 0, -4],
            foreR: [-4, 0, 0],
            fistR: [0, 720, 0],
            'fistR*': 0.001,
            head: [0, -28, 0],
            'footL@': [0, 0, 0.4],
          },
        ],
        [
          1.05,
          {
            chest: [-4, 20, 0],
            armR: [-70, 0, -10],
            foreR: [-20, 0, 0],
            fistR: [0, 720, 0],
            'fistR*': 0.001,
          },
        ],
      ],
    },
    smash: {
      w: [
        [
          0.5,
          {
            root: [-8, 0, 0],
            chest: [-22, 0, 0],
            armR: [-150, 0, -14],
            armL: [-150, 0, 14],
            foreR: [-36, 0, 0],
            foreL: [-36, 0, 0],
            head: [-6, 0, 0],
          },
        ],
        [
          1,
          {
            root: [-14, 0, 0],
            'root@': [0, 0.08, -0.1],
            chest: [-30, 0, 0],
            armR: [-176, 0, -6],
            armL: [-176, 0, 6],
            foreR: [-46, 0, 0],
            foreL: [-46, 0, 0],
            head: [-2, 0, 0],
            'lid@': [0, 0.06, 0],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [18, 0, 0],
            'root@': [0, -0.4, 0.24],
            chest: [44, 0, 0],
            armR: [-64, 0, 8],
            armL: [-64, 0, -8],
            foreR: [-8, 0, 0],
            foreL: [-8, 0, 0],
            head: [-30, 0, 0],
            'lid@': [0, 0.24, 0],
          },
          'in',
        ],
        [
          0.7,
          {
            root: [12, 0, 0],
            'root@': [0, -0.36, 0.14],
            chest: [42, 0, 0],
            armR: [-60, 0, 6],
            armL: [-60, 0, -6],
            head: [-24, 0, 0],
          },
        ],
        [1.2, {}],
      ],
    },
    // lowers its lid and simply keeps walking, faster
    rush: {
      w: [
        [
          1,
          {
            root: [16, 0, 0],
            'root@': [0, -0.14, -0.1],
            chest: [30, 0, 0],
            head: [-10, 0, 0],
            armR: [30, 0, -20],
            armL: [30, 0, 20],
            foreR: [-50, 0, 0],
            foreL: [-50, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.12,
          {
            root: [22, 0, 0],
            'root@': [0, -0.1, 0.1],
            chest: [34, 0, 0],
            head: [-14, 0, 0],
            armR: [40, 0, -24],
            armL: [40, 0, 24],
            foreR: [-40, 0, 0],
            foreL: [-40, 0, 0],
          },
        ],
      ],
    },
  },
  burst: 1,
};

/* ── the Potbelly ── */
export const POTBELLY = {
  view: 2,
  s: 1.1,
  stride: 0.62,
  lift: 0.12,
  legs: two(),
  lag: { door: [12, 0.2, 0, 0, 3], pipe: [18, 0.25, 1, 1, 0] },
  idle(t, add) {
    // fidgets, and blows on its tongs
    const b = Math.max(0, sn(t * 0.9)) ** 2;
    add({
      'root*': 1 + sn(t * 3) * 0.02,
      chest: [2, sn(t * 0.8) * 8, sn(t * 1.6) * 3],
      head: [b * 14, b * 18, 0],
      armL: [-20 - b * 60, 0, 14],
      foreL: [-40 - b * 50, -b * 30, 0],
      armR: [-20, 0, -18],
      foreR: [-50, 0, 0],
      'coal*': 1 + sn(t * 7) * 0.06,
      door: [0, 8 + sn(t * 2) * 6, 0],
    });
  },
  walk(g, add) {
    const a = g * TAU;
    add({
      'root@': [0, Math.abs(sn(a)) * 0.08, 0],
      root: [7, 0, sn(a) * 9],
      chest: [0, sn(a) * 12, 0],
      armR: [sn(a) * 34, 0, -30],
      armL: [-sn(a) * 34, 0, 30],
      foreR: [-60, 0, 0],
      foreL: [-60, 0, 0],
      door: [0, 14 + sn(a * 2) * 12, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.14, -0.1],
        root: [-24, 0, sn(t * 5) * 9],
        'footL@': [0.05, 0.05, 0.3],
        'footR@': [-0.05, 0.05, 0.3],
        armL: [-60, 0, 60],
        armR: [-60, 0, -60],
        head: [10, 0, sn(t * 5) * 14],
        door: [0, 110, 0],
      }),
  },
  clips: {
    // opens its own stomach, takes out a coal, and lobs it
    lob: {
      w: [
        [
          0.3,
          {
            door: [0, 118, 0],
            chest: [-6, 0, 0],
            armR: [-46, 0, 10],
            foreR: [-70, 40, 0],
            head: [28, 0, 0],
            armL: [-20, 0, 50],
          },
        ],
        [
          0.55,
          {
            door: [0, 124, 0],
            chest: [6, 0, 0],
            armR: [-40, 0, 16],
            foreR: [-84, 46, 0],
            head: [34, 0, 0],
            armL: [-20, 0, 50],
          },
        ],
        [
          1,
          {
            door: [0, 60, 0],
            chest: [-18, -30, 0],
            'root@': [0, 0, -0.08],
            armR: [-190, 0, -20],
            foreR: [-50, 0, 0],
            head: [-10, 22, 0],
            armL: [-80, 0, 20],
            foreL: [-10, 0, 0],
            'footL@': [0, 0.14, 0.12],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            door: [0, 40, 0],
            chest: [22, 30, 0],
            'root@': [0, -0.05, 0.14],
            armR: [-60, 0, 0],
            foreR: [-4, 0, 0],
            head: [-14, -20, 0],
            armL: [20, 0, 40],
            'footL@': [0, 0, 0.26],
          },
          'lin',
        ],
        [0.6, {}],
      ],
    },
    // leans right back and coughs three out of the chimney
    lob3: {
      w: [
        [
          0.6,
          {
            'root*': 0.86,
            chest: [16, 0, 0],
            head: [20, 0, 0],
            armR: [-30, 0, -60],
            armL: [-30, 0, 60],
            foreR: [-100, 0, 0],
            foreL: [-100, 0, 0],
          },
        ],
        [
          1,
          {
            'root*': 0.78,
            'root@': [0, 0, -0.04],
            chest: [22, 0, 0],
            head: [24, 0, 0],
            armR: [-20, 0, -70],
            armL: [-20, 0, 70],
            foreR: [-110, 0, 0],
            foreL: [-110, 0, 0],
            'coal*': 1.4,
          },
        ],
      ],
      h: [
        [
          0.07,
          {
            'root*': 1.24,
            'root@': [0, 0.14, 0],
            chest: [-20, 0, 0],
            head: [-24, 0, 0],
            'pipe*': 1.3,
            armR: [-10, 0, -90],
            armL: [-10, 0, 90],
            door: [0, 100, 0],
          },
          'lin',
        ],
        [0.5, {}],
      ],
    },
  },
  burst: 1,
};
