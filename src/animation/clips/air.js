// How the flying enemies move. Same format as clips/bajie.js: w the warning (0..1), h from the strike on (seconds).
// No two hang in the air alike: the specter trails, the skull bobs like a kettle, the bat flutters, the owl glides, the jelly pulses.
const sn = Math.sin,
  TAU = Math.PI * 2;

export const SPECTER = {
  view: 2.4,
  jolt: 1.4,
  lag: {
    t1: [6, 0.4, 3.2, 3, 1.4],
    t2: [5, 0.35, 3.6, 3.4, 1.8],
    t3: [4.4, 0.3, 4, 4, 2],
    hood: [8, 0.4, 1.5, 1, 1],
    foreL: [7, 0.4, 2, 2, 0],
    foreR: [7, 0.4, 2, 2, 0],
  },
  idle(t, add) {
    add({
      'root@': [sn(t * 0.7) * 0.08, sn(t * 1.4) * 0.1, 0],
      root: [4, 0, sn(t * 0.7) * 4],
      head: [8 + sn(t * 0.9) * 4, sn(t * 0.5) * 16, sn(t * 0.8) * 8],
      armL: [-22 + sn(t * 1.4) * 5, 0, 12],
      armR: [-22 + sn(t * 1.4 + 0.6) * 5, 0, -12],
      foreL: [-34, 0, 0],
      foreR: [-34, 0, 0],
      t1: [sn(t * 1.6) * 6, 0, sn(t * 1.2) * 6],
      t2: [sn(t * 1.6 - 0.8) * 9, 0, sn(t * 1.2 - 0.7) * 10],
      t3: [sn(t * 1.6 - 1.6) * 12, 0, sn(t * 1.2 - 1.4) * 14],
    });
  },
  walk(g, add) {
    add({
      root: [20, 0, 0],
      head: [-14, 0, 0],
      t1: [18, 0, 0],
      t2: [16, 0, sn(g * 5) * 8],
      t3: [14, 0, sn(g * 5 - 1) * 12],
      armL: [26, 0, 10],
      armR: [26, 0, -10],
      foreL: [-12, 0, 0],
      foreR: [-12, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        root: [22, 0, sn(t * 9) * 8],
        'root@': [0, -0.3, 0],
        head: [34, 0, 0],
        armL: [-6, 0, 34],
        armR: [-6, 0, -34],
        jaw: [16, 0, 0],
      }),
  },
  clips: {
    // folds into a thread, is gone, and unfolds behind you with its hands already up
    haunt: {
      w: [
        [
          0.25,
          {
            'root*': 1.12,
            armL: [-70, 0, 60],
            armR: [-70, 0, -60],
            head: [-16, 0, 0],
            jaw: [14, 0, 0],
          },
        ],
        [0.5, { 'root*': 0.02, root: [0, 200, 0] }, 'in'],
        [0.62, { 'root*': 0.02, root: [0, 200, 0] }],
        [
          0.82,
          {
            'root*': 1.08,
            'root@': [0, 0.25, -0.1],
            root: [-12, 0, 0],
            armL: [-165, 0, 26],
            armR: [-165, 0, -26],
            foreL: [-20, 0, 0],
            foreR: [-20, 0, 0],
            head: [-8, 0, 0],
            jaw: [22, 0, 0],
          },
          'out',
        ],
        [
          1,
          {
            'root@': [0, 0.32, -0.16],
            root: [-20, 0, 0],
            armL: [-178, 0, 30],
            armR: [-178, 0, -30],
            foreL: [-30, 0, 0],
            foreR: [-30, 0, 0],
            head: [2, 0, 0],
            jaw: [28, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.09,
          {
            'root@': [0, -0.15, 0.4],
            root: [38, 0, 0],
            armL: [-46, 0, -14],
            armR: [-46, 0, 14],
            foreL: [-12, 0, 0],
            foreR: [-12, 0, 0],
            head: [-20, 0, 0],
            jaw: [24, 0, 0],
          },
          'lin',
        ],
        [0.5, { root: [20, 0, 0], armL: [-10, 0, -10], armR: [-10, 0, 10] }],
      ],
    },
    // takes a breath it does not need, and lets it all go
    wail: {
      w: [
        [
          0.5,
          {
            root: [-20, 0, 0],
            'root@': [0, 0.1, -0.15],
            head: [-28, 0, 0],
            armL: [-60, 0, 70],
            armR: [-60, 0, -70],
            'body*': 1.06,
            jaw: [6, 0, 0],
          },
        ],
        [
          1,
          {
            root: [-26, 0, 0],
            'root@': [0, 0.16, -0.22],
            head: [-34, 0, 0],
            armL: [-80, 0, 84],
            armR: [-80, 0, -84],
            'body*': 1.12,
            jaw: [10, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.08,
          {
            root: [26, 0, 0],
            'root@': [0, 0, 0.2],
            head: [-26, 0, 0],
            armL: [10, 0, 50],
            armR: [10, 0, -50],
            jaw: [58, 0, 0],
            'jaw@': [0, -0.06, 0.02],
            'head*': 1.15,
          },
          'lin',
        ],
        [
          0.7,
          {
            root: [22, 0, 0],
            head: [-22, 0, 0],
            armL: [16, 0, 44],
            armR: [16, 0, -44],
            jaw: [54, 0, 0],
            'jaw@': [0, -0.06, 0.02],
            'head*': 1.1,
          },
        ],
        [1, {}],
      ],
    },
  },
  die: [
    [0.3, { root: [-30, 0, 0], armL: [-120, 0, 60], armR: [-120, 0, -60], jaw: [50, 0, 0] }],
    [1.1, { 'root*': 0.02, 'root@': [0, 1.2, 0], root: [0, 260, 0] }, 'in'],
  ],
  life: 1.1,
};

const flick = (t, add) =>
  add({
    f1: [sn(t * 13) * 7, 0, sn(t * 11) * 8],
    f2: [sn(t * 15 - 1) * 12, 0, sn(t * 12 - 1) * 14],
    f3: [sn(t * 17 - 2) * 18, 0, sn(t * 14 - 2) * 18],
    'f2*': 1 + sn(t * 19) * 0.16,
    'f3*': 1 + sn(t * 23) * 0.3,
  });
export const CINDER = {
  view: 2.3,
  lag: { jaw: [22, 0.3, 1, 0, 0] },
  after(f, dt, c, acc) {
    // the flames never hold still, whatever the head is doing
    const o = {};
    flick(f.t, (p) => Object.assign(o, p));
    for (const k of ['f1', 'f2', 'f3']) {
      const q = f.B[k].o;
      q.rotation.x += o[k][0] / 57;
      q.rotation.z += o[k][2] / 57;
      q.scale.setScalar((k === 'f1' ? (acc.fire ?? 1) : 1) * (o[k + '*'] ?? 1));
    }
  },
  idle(t, add) {
    // bobs and rattles like a lid on a pot
    add({
      'root@': [0, Math.abs(sn(t * 2.3)) * 0.14, 0],
      root: [sn(t * 4.6) * 3, sn(t * 0.7) * 14, sn(t * 2.3) * 7],
      jaw: [Math.max(0, sn(t * 9)) * 9, 0, 0],
    });
  },
  walk(g, add) {
    add({
      root: [16, 0, sn(g * TAU) * 8],
      'root@': [0, Math.abs(sn(g * TAU)) * 0.12, 0],
      jaw: [Math.max(0, sn(g * 12)) * 12, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({ root: [10, t * 260, 24], 'root@': [0, -0.55, 0], jaw: [26, 0, 0], fire: 0.35 }),
  },
  clips: {
    // rears back, cheeks glowing, then pours it out while the head turns after you
    breath: {
      w: [
        [0.35, { root: [-20, 0, 0], 'root@': [0, 0.12, -0.18], jaw: [4, 0, 0], fire: 0.6 }],
        [
          0.8,
          {
            root: [-34, 0, 0],
            'root@': [0, 0.22, -0.34],
            jaw: [12, 0, 0],
            'body*': 1.1,
            fire: 0.45,
          },
        ],
        [
          1,
          {
            root: [-30, 0, 0],
            'root@': [0, 0.2, -0.36],
            jaw: [22, 0, 0],
            'body*': 1.16,
            fire: 0.4,
          },
        ],
      ],
      h: [
        [0.1, { root: [14, 0, 0], 'root@': [0, -0.1, 0.12], jaw: [56, 0, 0], fire: 1.5 }, 'lin'],
        [1.5, { root: [10, 0, 0], 'root@': [0, -0.08, 0.05], jaw: [52, 0, 0], fire: 1.3 }],
        [1.8, { root: [24, 0, 8], 'root@': [0, -0.3, 0], jaw: [10, 0, 0], fire: 0.4 }],
        [2.4, { root: [18, 0, -6], 'root@': [0, -0.25, 0], fire: 0.7 }],
      ],
    },
    ram: {
      w: [
        [0.6, { root: [30, 0, 0], 'root@': [0, 0.1, -0.5], jaw: [0, 0, 0], fire: 1.2 }],
        [1, { root: [46, sn(1) * 4, 0], 'root@': [0, 0.05, -0.66], fire: 1.5 }],
      ],
      h: [
        [0.05, { root: [52, 0, 0], 'root@': [0, -0.25, 0.3], jaw: [30, 0, 0], fire: 1.8 }, 'lin'],
        [0.35, { root: [30, 0, 0], jaw: [10, 0, 0] }],
        [0.7, {}],
      ],
    },
  },
  burst: 1,
};

const flapB = (t, add, r = 1) => {
  const a = sn(t * 19),
    b = sn(t * 19 - 1);
  add({
    wingL: [0, 0, a * 52 * r + 8],
    wingR: [0, 0, -a * 52 * r - 8],
    tipL: [0, 0, b * 40 * r - 10],
    tipR: [0, 0, -b * 40 * r + 10],
    'root@': [0, -a * 0.06, 0],
  });
};
export const BAT = {
  view: 2,
  s: 1.15,
  lag: { earL: [18, 0.3, 1.5, 1, 0], earR: [18, 0.3, 1.5, 1, 0], feet: [10, 0.3, 3, 2, 0] },
  idle(t, add) {
    flapB(t, add);
    add({
      root: [10, 0, sn(t * 1.7) * 14],
      'root@': [sn(t * 2.3) * 0.12, sn(t * 3.1) * 0.12, 0],
      head: [-6, sn(t * 2.2) * 24, 0],
    });
  },
  walk(g, add, f) {
    flapB(f.t, add);
    add({ root: [28, 0, sn(f.t * 2.4) * 18], head: [-20, 0, 0], feet: [30, 0, 0] });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.75, 0],
        root: [70, t * 90, 0],
        wingL: [0, 0, -40],
        wingR: [0, 0, 40],
        tipL: [0, 0, -40],
        tipR: [0, 0, 40],
      }),
  },
  clips: {
    // hangs itself upside down in the air, folds up, and screams a ring
    screech: {
      w: [
        [
          0.3,
          {
            root: [0, 0, 178],
            'root@': [0, 2.7, 0],
            wingL: [20, 40, 60],
            wingR: [20, -40, -60],
            tipL: [0, 60, 40],
            tipR: [0, -60, -40],
          },
        ],
        [
          1,
          {
            root: [-10, 0, 180],
            'root@': [0, 2.78, 0],
            wingL: [30, 62, 66],
            wingR: [30, -62, -66],
            tipL: [0, 74, 50],
            tipR: [0, -74, -50],
            head: [16, 0, 0],
            'body*': 0.92,
            jaw: [8, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.07,
          {
            root: [14, 0, 180],
            'root@': [0, 2.66, 0],
            wingL: [0, 0, 14],
            wingR: [0, 0, -14],
            tipL: [0, 0, 10],
            tipR: [0, 0, -10],
            head: [-30, 0, 0],
            'head*': 1.25,
            jaw: [52, 0, 0],
          },
          'lin',
        ],
        [
          0.45,
          {
            root: [10, 0, 180],
            'root@': [0, 2.7, 0],
            wingL: [0, 0, 10],
            wingR: [0, 0, -10],
            head: [-26, 0, 0],
            'head*': 1.2,
            jaw: [46, 0, 0],
          },
        ],
        [0.75, {}],
      ],
    },
    dive: {
      w: [
        [
          1,
          {
            root: [-30, 0, 0],
            'root@': [0, 0.2, -0.1],
            wingL: [0, 20, 40],
            wingR: [0, -20, -40],
            jaw: [20, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.1,
          {
            root: [64, 0, 0],
            wingL: [0, 60, 20],
            wingR: [0, -60, -20],
            tipL: [0, 40, 0],
            tipR: [0, -40, 0],
            jaw: [44, 0, 0],
            head: [-40, 0, 0],
          },
          'lin',
        ],
      ],
    },
  },
  burst: 1,
};
BAT.clips.nibble = BAT.clips.dive;
BAT.clips.swoop = BAT.clips.dive;

export const OWL = {
  view: 2.4,
  s: 1.1,
  lag: { tail: [9, 0.35, 2.5, 2, 1.5] },
  idle(t, add) {
    // long slow strokes, and a head that turns further than it should
    const a = sn(t * 4.4),
      b = sn(t * 4.4 - 0.9),
      l = Math.max(-1, Math.min(1, sn(t * 0.6) * 2.4));
    add({
      wingL: [0, 0, a * 30 + 6],
      wingR: [0, 0, -a * 30 - 6],
      tipL: [0, 0, b * 34 - 4],
      tipR: [0, 0, -b * 34 + 4],
      'root@': [0, -a * 0.13, 0],
      head: [6, l * 95, l * 10],
      legL: [16, 0, 0],
      legR: [16, 0, 0],
    });
  },
  walk(g, add, f) {
    const b = sn(f.t * 1.3) * 16;
    add({
      root: [24, 0, b],
      wingL: [0, 0, 12 + sn(f.t * 3) * 10],
      wingR: [0, 0, -12 - sn(f.t * 3) * 10],
      tipL: [0, 0, 6],
      tipR: [0, 0, -6],
      head: [-20, 0, -b],
      legL: [50, 0, 0],
      legR: [50, 0, 0],
      tail: [10, 0, 0],
    });
  },
  moods: {
    stun: (t, add) =>
      add({
        'root@': [0, -0.7, 0],
        root: [0, 0, sn(t * 7) * 10],
        wingL: [0, 0, -34],
        wingR: [0, 0, 34],
        tipL: [0, 0, -50],
        tipR: [0, 0, 50],
        head: [20, t * 400, 0],
      }),
  },
  clips: {
    // climbs, spreads, and shakes its pinions loose: they come down where you are heading
    icefall: {
      w: [
        [
          0.4,
          {
            'root@': [0, 0.5, -0.2],
            root: [-36, 0, 0],
            wingL: [-20, 0, 58],
            wingR: [-20, 0, -58],
            tipL: [0, 0, 30],
            tipR: [0, 0, -30],
            head: [20, 0, 0],
          },
        ],
        [
          1,
          {
            'root@': [0, 0.7, -0.25],
            root: [-44, 0, 0],
            wingL: [-30, 0, 76],
            wingR: [-30, 0, -76],
            tipL: [0, 0, 44],
            tipR: [0, 0, -44],
            head: [30, 0, 0],
            legL: [-40, 0, 0],
            legR: [-40, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.08,
          {
            'root@': [0, 0.5, 0.1],
            root: [16, 0, 0],
            wingL: [20, 0, -46],
            wingR: [20, 0, 46],
            tipL: [0, 0, -50],
            tipR: [0, 0, 50],
            head: [-10, 0, 0],
          },
          'lin',
        ],
        [
          0.3,
          { 'root@': [0, 0.65, 0], root: [-14, 0, 0], wingL: [-10, 0, 40], wingR: [-10, 0, -40] },
        ],
        [
          0.38,
          {
            'root@': [0, 0.45, 0.1],
            root: [16, 0, 0],
            wingL: [20, 0, -46],
            wingR: [20, 0, 46],
            tipL: [0, 0, -50],
            tipR: [0, 0, 50],
          },
          'lin',
        ],
        [0.9, {}],
      ],
    },
    // talons first, in silence
    talon: {
      w: [
        [
          0.6,
          {
            'root@': [0, 0.55, -0.3],
            root: [-30, 0, 0],
            wingL: [0, 20, 50],
            wingR: [0, -20, -50],
            legL: [-50, 0, 0],
            legR: [-50, 0, 0],
            head: [20, 0, 0],
          },
        ],
        [
          1,
          {
            'root@': [0, 0.6, -0.4],
            root: [10, 0, 0],
            wingL: [0, 40, 40],
            wingR: [0, -40, -40],
            tipL: [0, 40, 0],
            tipR: [0, -40, 0],
          },
        ],
      ],
      h: [
        [
          0.12,
          {
            'root@': [0, -0.3, 0.2],
            root: [-46, 0, 0],
            wingL: [0, -10, 40],
            wingR: [0, 10, -40],
            legL: [-70, 0, 0],
            legR: [-70, 0, 0],
            'legL@': [0, 0, 0.1],
            'legR@': [0, 0, 0.1],
            head: [40, 0, 0],
          },
          'lin',
        ],
        [0.5, { 'root@': [0, 0.3, 0] }],
        [0.8, {}],
      ],
    },
  },
  burst: 1,
};

export const JELLY = {
  view: 2.6,
  s: 1.05,
  lag: Object.fromEntries(
    'abcdef'
      .split('')
      .flatMap((k, i) =>
        [1, 2, 3].map((n) => [k + n, [7 - n, 0.3, 1.6 + n * 0.5, 1.6 + n * 0.5, 0.5 + n * 0.3]]),
      ),
  ),
  idle(t, add) {
    // one pulse, one drift: the bell shuts, the cords stream, everything hangs a moment
    const u = (t * 0.55) % 1,
      p = u < 0.22 ? sn((u / 0.22) * Math.PI) : 0,
      o = {
        'root*': 1 + p * 0.2,
        'root@': [
          0,
          u < 0.4 ? sn((u / 0.4) * Math.PI * 0.5) * 0.24 : 0.24 * (1 - (u - 0.4) / 0.6),
          0,
        ],
        root: [0, 0, sn(t * 0.6) * 6],
        'core*': 1 + sn(t * 9) * 0.1,
      };
    'abcdef'.split('').forEach((k, i) => {
      const a = (i / 6) * TAU + 0.3,
        w = 14 - p * 30 + sn(t * 1.8 + i) * 6;
      for (const n of [1, 2, 3])
        o[k + n] = [-Math.cos(a) * w * (n === 1 ? 1 : 0.7), 0, sn(a) * w * (n === 1 ? 1 : 0.7)];
    });
    add(o);
  },
  walk(g, add, f) {
    JELLY.idle(f.t, add);
    add({ root: [18, 0, 0] });
  },
  moods: {
    stun: (t, add) =>
      add({ 'root@': [0, -0.85, 0], root: [0, 0, 30 + sn(t * 5) * 6], 'root*': 0.8, 'core*': 0.4 }),
  },
  clips: {
    // gathers its cords under it like a fist, the storm swells, and it all goes out at once
    zap: {
      w: [
        [0.4, { 'root*': 1.14, 'root@': [0, 0.3, 0], 'core*': 1.5, ...cords(-34, -30) }],
        [0.9, { 'root*': 1.28, 'root@': [0, 0.36, 0], 'core*': 2, ...cords(-46, -44) }],
        [1, { 'root*': 1.34, 'root@': [0, 0.4, 0], 'core*': 2.2, ...cords(-50, -50) }],
      ],
      h: [
        [0.06, { 'root*': 0.66, 'root@': [0, -0.05, 0], 'core*': 2.4, ...cords(78, 10) }, 'lin'],
        [0.35, { 'root*': 0.8, 'core*': 0.7, ...cords(50, 20) }],
        [0.9, { 'core*': 0.6 }],
      ],
    },
    // whips two cords forward
    sting: {
      w: [
        [
          0.7,
          {
            root: [-34, 0, 0],
            'root@': [0, 0.1, -0.3],
            a1: [60, 0, 0],
            a2: [40, 0, 0],
            f1: [60, 0, 0],
            f2: [40, 0, 0],
          },
        ],
        [
          1,
          {
            root: [-40, 0, 0],
            'root@': [0, 0.12, -0.36],
            a1: [70, 0, 0],
            a2: [50, 0, 0],
            a3: [40, 0, 0],
            f1: [70, 0, 0],
            f2: [50, 0, 0],
            f3: [40, 0, 0],
          },
        ],
      ],
      h: [
        [
          0.08,
          {
            root: [30, 0, 0],
            'root@': [0, -0.1, 0.3],
            a1: [-104, 0, 0],
            a2: [-6, 0, 0],
            f1: [-104, 0, 0],
            f2: [-6, 0, 0],
            'a2*': 1.7,
            'f2*': 1.7,
          },
          'lin',
        ],
        [0.45, {}],
      ],
    },
  },
  burst: 1,
};
function cords(a, b) {
  const o = {};
  'abcdef'.split('').forEach((k, i) => {
    const q = (i / 6) * TAU + 0.3;
    o[k + 1] = [-Math.cos(q) * a, 0, sn(q) * a];
    o[k + 2] = [-Math.cos(q) * b, 0, sn(q) * b];
    o[k + 3] = [-Math.cos(q) * b * 0.5, 0, sn(q) * b * 0.5];
  });
  return o;
}
