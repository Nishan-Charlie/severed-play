// The Draugr King's body language. Everything he does comes up out of the ground: slow, stiff, all from the back and hips.
// f.big (0..1) is how far he has grown. The figure itself is scaled in the fight; here the chest and arms thicken as well and
// the head does not keep up, so at full size he reads as a giant and not as a near man.
// The axe is moved as a thing of its own and both hands follow it, as in clips/bajie.js.
const sn = Math.sin,
  TAU = Math.PI * 2,
  carry = { axe: [-46, 4, -70], 'axe@': [-0.17, 0.1, -0.06], gripL: 0 };
const grow = (add, f) => {
  const b = f.big || 0;
  add({
    'chest*': 1 + b * 0.13,
    'armL*': 1 + b * 0.12,
    'armR*': 1 + b * 0.12,
    'head*': 1 - b * 0.14,
    'frost*': 1 + b * 0.5,
  });
};
export const DRAUGR = {
  s: 1.16,
  view: 2.9,
  stride: 1.25,
  duty: 0.68,
  lift: 0.13,
  life: 5.5,
  jolt: 0.35,
  legs: [
    { up: 'legL', lo: 'shinL', foot: 'footL', off: 0 },
    { up: 'legR', lo: 'shinR', foot: 'footR', off: 0.5 },
  ],
  grips: [
    {
      key: 'gripR',
      up: 'armR',
      lo: 'foreR',
      hand: 'handR',
      to: 'axe',
      at: [-0.22, 0.01, 0],
      hint: [-0.8, -0.8, -0.6],
    },
    {
      key: 'gripL',
      up: 'armL',
      lo: 'foreL',
      hand: 'handL',
      to: 'axe',
      at: [0.4, 0.01, 0],
      hint: [0.8, -0.8, -0.6],
    },
  ],
  lag: {
    cape: [7, 0.4, 1.8, 0.8, 0.6],
    cape2: [5.5, 0.35, 2.6, 1.2, 1],
    skirtF: [8, 0.35, 2.2, 0.8, 0.4],
    beard: [10, 0.4, 1.2, 1, 0.8],
    beard2: [8, 0.35, 1.8, 1.6, 1],
  },
  stand: {
    footL: [0, 14, 0],
    footR: [0, -14, 0],
    'footL@': [0.06, 0, 0.05],
    'footR@': [-0.06, 0, -0.05],
    'root@': [0, -0.05, 0],
    chest: [8, 0, 0],
  },
  after(f, dt, c, acc) {
    f.big = f.big || 0;
  },
  idle(t, add, f) {
    // he does not breathe. He settles, like a house, and the head turns after everything else has stopped
    const l = Math.max(-1, Math.min(1, sn(t * 0.45) * 2.6));
    grow(add, f);
    add(carry);
    add({
      chest: [sn(t * 0.8) * 1.5, -8, sn(t * 0.55) * 1.5],
      head: [10, 8 + l * 24, l * 6],
      jaw: [3, 0, 0],
      armL: [-6, 0, 12],
      foreL: [-24, 0, 0],
      handL: [sn(t * 1.7) * 14, 0, 0],
    });
  },
  // a grave walk: one leg swings, the other is dragged up to it
  walk(g, add, f) {
    const a = g * TAU,
      b = Math.max(0, sn(a));
    grow(add, f);
    add(carry);
    add({
      root: [6 + b * 3, 0, sn(a) * 4],
      'root@': [sn(a) * 0.04, Math.abs(Math.cos(a)) * 0.04 - 0.04, 0],
      hips: [0, sn(a) * 9, 0],
      chest: [4 + b * 5, -sn(a) * 10 - 6, 0],
      head: [6 - b * 4, sn(a) * 6, 0],
      armL: [sn(a) * 24, 0, 12],
      foreL: [-28, 0, 0],
    });
  },
  moods: {
    // the frost comes off him in sheets and he folds over the axe
    stun: (t, add, f) => {
      grow(add, f);
      add({
        'root@': [0, -0.3, 0],
        root: [4, 0, sn(t * 3) * 2],
        'footL@': [0.06, 0, 0.32],
        'footR@': [-0.06, 0.05, -0.32],
        footR: [46, 0, 0],
        chest: [24, 0, 0],
        head: [28 + sn(t * 5) * 4, sn(t * 2.6) * 14, 0],
        jaw: [16, 0, 0],
        axe: [0, 0, 86],
        'axe@': [-0.12, -0.02, 0.2],
        gripL: 0,
        armL: [-34, 0, 14],
        foreL: [-60, 0, 0],
      });
    },
    // both arms out, head back: he drinks the cold out of the room
    roar: (t, add, f, c) => {
      const u = Math.min(1, (c.t || 0) / 0.9);
      grow(add, f);
      add({
        'root@': [0, -0.14 + u * 0.18, 0],
        chest: [-10 - u * 16, 0, 0],
        head: [-26 * u, 0, 0],
        jaw: [44 * u, 0, 0],
        armL: [-46 * u, 0, 74 * u],
        foreL: [-34, 0, 0],
        axe: [-20, -30 * u, -40],
        'axe@': [-0.42 * u, 0.12, -0.1],
        gripL: 0,
      });
    },
    // he gets up from where he was sitting
    spawn: (t, add, f, c) => {
      const u = Math.min(1, (c.t || 0) / 1.1);
      add(carry);
      add({
        'root@': [0, -0.46 * (1 - u), -0.1 * (1 - u)],
        'footL@': [0, 0, 0.34 * (1 - u)],
        'footR@': [0, 0, 0.34 * (1 - u)],
        chest: [34 * (1 - u), 0, 0],
        head: [26 * (1 - u), 0, 0],
      });
    },
  },
  clips: {
    // The Barrow Door: one plain, slow swing. Nothing hidden in it
    door: {
      w: [
        [
          0.45,
          {
            root: [0, -14, 0],
            'root@': [-0.05, -0.1, -0.08],
            chest: [2, -48, 0],
            head: [6, 50, 0],
            axe: [-60, -52, -28],
            'axe@': [-0.2, 0.14, -0.2],
            'footL@': [0.04, 0.16, 0.2],
          },
        ],
        [
          1,
          {
            root: [6, -12, 0],
            'root@': [0, -0.14, 0.02],
            chest: [4, -60, 0],
            head: [4, 62, 0],
            axe: [-70, -58, -20],
            'axe@': [-0.2, 0.14, -0.22],
            'footL@': [0.06, 0, 0.4],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [8, 10, 0],
            'root@': [0, -0.18, 0.16],
            chest: [8, 14, 0],
            head: [2, -8, 0],
            axe: [-80, 46, 2],
            'axe@': [0, 0.08, 0.12],
            'footL@': [0.06, 0, 0.4],
          },
          'lin',
        ],
        [
          0.28,
          {
            root: [6, 20, 0],
            'root@': [0.02, -0.14, 0.16],
            chest: [6, 58, 0],
            head: [4, -44, 0],
            axe: [-80, 96, -4],
            'axe@': [0.16, 0.08, 0],
            'footL@': [0.06, 0, 0.4],
          },
          'out',
        ],
        [1.0, carry],
      ],
    },
    // Grave Axe: off the shoulder and down across, then back up the way it came
    axe1: {
      w: [
        [
          0.5,
          {
            root: [-4, -8, 0],
            'root@': [0, -0.06, -0.08],
            chest: [-10, -34, 6],
            head: [18, 34, 0],
            jaw: [12, 0, 0],
            axe: [-20, -30, -88],
            'axe@': [-0.12, 0.34, -0.18],
            'footL@': [0.04, 0.12, 0.1],
          },
        ],
        [
          1,
          {
            root: [-8, -10, 0],
            'root@': [0, -0.02, -0.1],
            chest: [-20, -42, 8],
            head: [22, 42, 0],
            jaw: [14, 0, 0],
            axe: [-20, -34, -112],
            'axe@': [-0.08, 0.44, -0.26],
            'footL@': [0.06, 0.2, 0.26],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [12, 6, 0],
            'root@': [0, -0.22, 0.24],
            chest: [14, 16, -6],
            head: [0, -10, 0],
            axe: [-30, 50, 2],
            'axe@': [0.02, 0.12, 0.14],
            'footL@': [0.06, 0, 0.5],
          },
          'lin',
        ],
        [
          0.24,
          {
            root: [10, 16, 0],
            'root@': [0.03, -0.22, 0.22],
            chest: [16, 46, -8],
            head: [0, -34, 0],
            axe: [-30, 92, 20],
            'axe@': [0.18, 0.02, 0.02],
            'footL@': [0.06, 0, 0.5],
          },
          'out',
        ],
      ],
    },
    axe2: {
      w: [
        [
          1,
          {
            root: [8, 20, 0],
            'root@': [0.02, -0.22, 0.16],
            chest: [12, 62, -4],
            head: [2, -48, 0],
            axe: [-150, 98, 14],
            'axe@': [0.2, 0.0, -0.04],
            'footL@': [0.06, 0, 0.45],
            'footR@': [-0.06, 0.18, 0.2],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [6, -6, 0],
            'root@': [0, -0.16, 0.3],
            chest: [2, -10, 4],
            head: [2, 12, 0],
            axe: [-150, 20, -10],
            'axe@': [0, 0.14, 0.12],
            'footL@': [0.04, 0, 0.1],
            'footR@': [-0.08, 0, 0.5],
          },
          'lin',
        ],
        [
          0.24,
          {
            root: [0, -18, 0],
            'root@': [-0.02, -0.1, 0.24],
            chest: [-10, -52, 6],
            head: [4, 44, 0],
            axe: [-110, -56, -50],
            'axe@': [-0.16, 0.26, -0.06],
            'footR@': [-0.08, 0, 0.5],
          },
          'out',
        ],
        [0.9, { ...carry, chest: [10, -10, 0], 'footR@': [-0.04, 0, 0.2] }],
        [1.2, carry],
      ],
    },
    // Barrow Stomp: the knee comes up to his chest, and the foot freezes where it lands
    stomp: {
      w: [
        [
          0.4,
          {
            root: [-4, 0, 6],
            'root@': [0.1, -0.02, 0],
            chest: [6, 0, 4],
            head: [14, 0, 0],
            ...carry,
            armL: [-10, 0, 40],
            'footR@': [0.04, 0.42, 0.24],
            footR: [-10, 0, 0],
          },
        ],
        [
          0.88,
          {
            root: [-10, 0, 9],
            'root@': [0.14, 0.02, -0.04],
            chest: [10, 0, 6],
            head: [16, 0, 0],
            jaw: [26, 0, 0],
            ...carry,
            armL: [-20, 0, 62],
            'footR@': [0.04, 0.68, 0.32],
            footR: [-20, 0, 0],
          },
        ],
        [
          1,
          {
            root: [6, 0, -2],
            'root@': [0, -0.16, 0.08],
            chest: [12, 0, 0],
            head: [6, 0, 0],
            ...carry,
            armL: [10, 0, 40],
            'footR@': [-0.04, 0, 0.3],
          },
          'in',
        ],
      ],
      h: [
        [
          0.08,
          {
            root: [8, 0, -3],
            'root@': [0, -0.24, 0.1],
            chest: [16, 0, 0],
            head: [2, 0, 0],
            ...carry,
            armL: [14, 0, 30],
            'footR@': [-0.04, 0, 0.3],
          },
        ],
        // stuck: he pulls at it, twice
        [
          0.6,
          {
            root: [0, 0, 5],
            'root@': [0.06, -0.1, 0],
            chest: [6, 10, 0],
            head: [30, -10, 0],
            ...carry,
            'footR@': [-0.04, 0, 0.3],
          },
        ],
        [
          0.8,
          {
            root: [4, 0, 0],
            'root@': [0, -0.14, 0.04],
            chest: [12, 0, 0],
            head: [30, -10, 0],
            ...carry,
            'footR@': [-0.04, 0, 0.3],
          },
        ],
        [
          1.15,
          {
            root: [-4, 0, 8],
            'root@': [0.1, -0.06, -0.06],
            chest: [4, 14, 0],
            head: [32, -12, 0],
            jaw: [18, 0, 0],
            ...carry,
            'footR@': [-0.04, 0, 0.3],
          },
        ],
        [1.4, { root: [-8, 0, 2], ...carry, 'footR@': [-0.04, 0.24, 0.1] }, 'out'],
        [1.7, carry],
      ],
      ev: [[1, 'stamp']],
    },
    // Dead Man's Grip: the open hand comes up and the fingers crack, one at a time. On the fifth he takes hold
    grip: {
      w: [
        [
          0.2,
          {
            root: [0, 8, 0],
            chest: [4, -16, 0],
            head: [10, 14, 0],
            ...carry,
            armL: [-64, 10, 10],
            foreL: [-40, 0, 0],
            handL: [-30, 0, 0],
          },
        ],
        [
          0.8,
          {
            root: [-4, 14, 0],
            'root@': [0, -0.08, -0.1],
            chest: [0, 26, 0],
            head: [12, -20, 0],
            jaw: [8, 0, 0],
            ...carry,
            armL: [-84, 24, 20],
            foreL: [-66, 0, 0],
            handL: [-50, 0, 0],
            'handL*': 1.25,
          },
        ],
        [
          1,
          {
            root: [-8, 20, 0],
            'root@': [0, -0.12, -0.16],
            chest: [-4, 38, 0],
            head: [10, -34, 0],
            jaw: [14, 0, 0],
            ...carry,
            armL: [-80, 40, 24],
            foreL: [-86, 0, 0],
            handL: [-60, 0, 0],
            'handL*': 1.4,
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            root: [18, -16, 0],
            'root@': [0, -0.2, 0.42],
            chest: [22, -34, 0],
            head: [-16, 28, 0],
            jaw: [30, 0, 0],
            ...carry,
            armL: [-96, -10, 0],
            foreL: [-4, 0, 0],
            handL: [10, 0, 0],
            'handL*': 1.5,
            'footL@': [0.02, 0, 0.6],
          },
          'lin',
        ],
        [
          0.5,
          {
            root: [10, -10, 0],
            'root@': [0, -0.14, 0.3],
            chest: [10, -20, 0],
            head: [-10, 16, 0],
            jaw: [34, 0, 0],
            ...carry,
            armL: [-104, -8, 0],
            foreL: [-20, 0, 0],
            handL: [-60, 0, 0],
            'handL*': 1.4,
            'footL@': [0.02, 0, 0.5],
          },
        ],
        [
          1.3,
          { chest: [14, 0, 0], head: [20, 0, 0], ...carry, armL: [-30, 0, 10], foreL: [-30, 0, 0] },
        ],
        [1.6, carry],
      ],
      ev: [
        [0.16, 'crack'],
        [0.32, 'crack'],
        [0.48, 'crack'],
        [0.64, 'crack'],
        [0.8, 'crack'],
      ],
    },
    // Frost Breath: back on his heels, the beard goes white, and then the whole length of the hall
    breath: {
      w: [
        [
          0.6,
          {
            root: [-14, 0, 0],
            'root@': [0, -0.04, -0.14],
            chest: [-18, 0, 0],
            head: [-8, 0, 0],
            jaw: [4, 0, 0],
            'chest*': 1.1,
            ...carry,
            armL: [10, 0, 44],
            'beard2*': 1.3,
          },
        ],
        [
          1,
          {
            root: [-20, 0, 0],
            'root@': [0, -0.04, -0.2],
            chest: [-24, 0, 0],
            head: [-6, 0, 0],
            jaw: [10, 0, 0],
            'chest*': 1.18,
            ...carry,
            armL: [16, 0, 56],
            'beard2*': 1.6,
            'footL@': [0.06, 0, 0.1],
          },
        ],
      ],
      h: [
        [
          0.12,
          {
            root: [12, 0, 0],
            'root@': [0, -0.12, 0.16],
            chest: [22, 0, 0],
            head: [-22, 0, 0],
            jaw: [46, 0, 0],
            ...carry,
            armL: [24, 0, 40],
            'footL@': [0.06, 0, 0.3],
          },
          'lin',
        ],
        [
          0.8,
          {
            root: [10, 0, 0],
            'root@': [0, -0.1, 0.12],
            chest: [20, 0, 0],
            head: [-20, 0, 0],
            jaw: [42, 0, 0],
            ...carry,
            armL: [22, 0, 36],
            'footL@': [0.06, 0, 0.3],
          },
        ],
        [1.4, carry],
      ],
    },
    // Cairn Toss: the axe goes into the ground beside him, both hands go under the floor, and he stands up with it
    toss: {
      w: [
        [
          0.25,
          {
            'root@': [0, -0.44, 0.02],
            root: [12, 0, 0],
            'footL@': [0.12, 0, 0.12],
            'footR@': [-0.12, 0, -0.02],
            chest: [44, 0, 0],
            head: [-20, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.5],
            gripR: 0,
            gripL: 0,
            armL: [-60, 0, 14],
            armR: [-60, 0, -14],
            foreL: [-6, 0, 0],
            foreR: [-6, 0, 0],
          },
        ],
        [
          0.42,
          {
            'root@': [0, -0.48, 0.0],
            root: [12, 0, 0],
            'footL@': [0.12, 0, 0.12],
            'footR@': [-0.12, 0, -0.02],
            chest: [48, 0, 0],
            head: [-14, 0, 0],
            jaw: [20, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.5],
            gripR: 0,
            gripL: 0,
            armL: [-58, 0, 10],
            armR: [-58, 0, -10],
            foreL: [-6, 0, 0],
            foreR: [-6, 0, 0],
          },
        ],
        [
          0.58,
          {
            'root@': [0, 0, -0.06],
            root: [-10, 0, 0],
            chest: [-10, 0, 0],
            head: [-14, 0, 0],
            jaw: [26, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.5],
            gripR: 0,
            gripL: 0,
            armL: [-172, 0, 10],
            armR: [-172, 0, -10],
            foreL: [-14, 0, 0],
            foreR: [-14, 0, 0],
            'footL@': [0.08, 0, 0.16],
          },
          'out',
        ],
        [
          1,
          {
            'root@': [0, -0.02, -0.1],
            root: [-14, 0, 0],
            chest: [-16, 0, 0],
            head: [-6, 0, 0],
            jaw: [20, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.5],
            gripR: 0,
            gripL: 0,
            armL: [-180, 0, 10],
            armR: [-180, 0, -10],
            foreL: [-20, 0, 0],
            foreR: [-20, 0, 0],
            'footL@': [0.08, 0.1, 0.24],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            'root@': [0, -0.2, 0.3],
            root: [16, 0, 0],
            chest: [34, 0, 0],
            head: [-26, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.7],
            gripR: 0,
            gripL: 0,
            armL: [-90, 0, 4],
            armR: [-90, 0, -4],
            foreL: [0, 0, 0],
            foreR: [0, 0, 0],
            'footL@': [0.08, 0, 0.5],
          },
          'lin',
        ],
        [
          0.8,
          {
            'root@': [0, -0.1, 0.1],
            chest: [20, 0, 0],
            head: [0, 0, 0],
            axe: [0, 0, 78],
            'axe@': [-0.78, 0.1, -0.5],
            gripR: 0,
            gripL: 0,
            armL: [-20, 0, 12],
            armR: [-20, 0, -12],
          },
        ],
        [1.3, carry],
      ],
      ev: [
        [0.3, 'dig'],
        [0.46, 'lift'],
      ],
    },
  },
  // the cold leaves him first, then the size, and there is only an old man in a crown
  die: [
    [
      0.6,
      {
        'root@': [0, -0.36, 0],
        'footL@': [0.06, 0, 0.34],
        'footR@': [-0.06, 0.05, -0.34],
        footR: [46, 0, 0],
        chest: [20, 0, 0],
        head: [10, 0, 0],
        axe: [0, 0, 86],
        'axe@': [-0.12, 0, 0.2],
        gripL: 0,
        armL: [-60, 0, 0],
        foreL: [-60, 0, 0],
        jaw: [20, 0, 0],
      },
    ],
    [
      1.7,
      {
        'root@': [0, -0.42, 0],
        'root*': 0.94,
        'footL@': [0.06, 0, 0.34],
        'footR@': [-0.06, 0.05, -0.34],
        footR: [46, 0, 0],
        chest: [32, 0, 0],
        head: [36, 0, 0],
        axe: [0, 0, 86],
        'axe@': [-0.12, 0, 0.2],
        gripL: 0,
        armL: [-20, 0, 8],
        foreL: [-20, 0, 0],
      },
    ],
    [
      2.4,
      {
        root: [74, 0, 12],
        'root@': [0.1, 0.12, -0.3],
        chest: [10, 0, 0],
        head: [20, 40, 0],
        'footL@': [0.06, 0.04, -0.7],
        'footR@': [-0.06, 0.04, -0.8],
        footL: [70, 0, 0],
        footR: [70, 0, 0],
        axe: [0, 0, 10],
        'axe@': [-0.9, -0.2, 0.2],
        gripL: 0,
        gripR: 0,
        armL: [-130, 0, 30],
        armR: [-110, 0, -40],
      },
      'in',
    ],
  ],
};
