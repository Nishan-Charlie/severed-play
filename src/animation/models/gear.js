// Weapons and thrown things. Code-built models, replaced by baked CC0 models from assets/weapons.json where they exist.
import { THREE, V, weld, piece, RB, TAU } from '../../core/core.js';
import { k, H, c, blade, t, s, BONE, lock, Q3 } from './kit.js';

// thrown things
export const THROWN = {
  star: () =>
    weld([
      ...[0, 1, 2, 3].map((i) =>
        [
          k(0.09, 0.3, 4),
          '#c3cad6',
          [Math.sin(i * H) * 0.2, 0, Math.cos(i * H) * 0.2],
          [H, 0, -i * H],
          [1, 1, 0.35],
        ].map((v, j) =>
          j === 3 ? [H * Math.cos(i * H), 0, -H * Math.sin(i * H)] : j === 4 ? [1, 1, 1] : v,
        ),
      ),
      [c(0.1, 0.1, 0.05, 10), '#2b2233'],
    ]),
  kunai: () =>
    weld([
      [blade(0.42, 0.15, 0.03, 0.3), '#dfe6ee', [0, 0, 0.05]],
      [c(0.025, 0.025, 0.26, 6), '#b5352b', [0, 0, -0.08], [H, 0, 0]],
      [t(0.06, 0.018), '#c3cad6', [0, 0, -0.25], [H, 0, 0]],
    ]),
  moon: () =>
    weld([
      [new THREE.TorusGeometry(0.42, 0.09, 8, 20, 4), '#e6c8ff', [0, 0, 0], [H, 0, 0], [1, 1, 0.6]],
    ]),
  knife: () =>
    weld([
      [blade(0.5, 0.13, 0.03, 0.25), '#dfe6ee', [0, 0, 0.02]],
      [RB(0.07, 0.07, 0.24, 0.02), '#7b3f26', [0, 0, -0.12]],
      [RB(0.22, 0.05, 0.05, 0.02), '#d8a640', [0, 0, 0.01]],
    ]),
  skull: () =>
    weld([
      [s(0.27), BONE],
      [RB(0.28, 0.14, 0.26, 0.05), BONE, [0, -0.2, 0.04]],
      ...[-1, 1].map((d) => [s(0.08), '#1a1420', [d * 0.1, 0.02, 0.22]]),
    ]),
  rib: () =>
    weld([
      [new THREE.TorusGeometry(0.4, 0.07, 8, 18, 3.4), BONE, [0, 0, 0], [H, 0, 0]],
      [s(0.1), BONE, [0.4, 0, 0]],
      [s(0.1), BONE, [-0.38, 0, -0.1]],
    ]),
  banana: () =>
    weld([
      [new THREE.TorusGeometry(0.36, 0.11, 9, 18, 2.6), '#ffdb3d', [0, 0, 0], [H, 0, 0]],
      [s(0.07), '#6d4a1c', [0.36, 0, 0]],
      [s(0.07), '#6d4a1c', [-0.31, 0, 0.18]],
    ]),
  peel: () =>
    weld([
      ...[0, 1, 2, 3].map((i) => [
        lock(0.13, 0.5, 0.22),
        i % 2 ? '#ffe98a' : '#ffdb3d',
        [Math.sin(i * H) * 0.22, 0.1, Math.cos(i * H) * 0.22],
        [1.35 * Math.cos(i * H), 0, -1.35 * Math.sin(i * H)],
      ]),
      [s(0.1), '#6d4a1c', [0, 0.14, 0]],
    ]),
  pixel: () => weld([[Q3(0.2, 0.2, 0.2), '#8cf06a']]),
  block: () =>
    weld([
      [Q3(0.62, 0.62, 0.62), '#d98f35'],
      ...[-1, 1].flatMap((a) =>
        [-1, 1].map((b) => [Q3(0.12, 0.64, 0.12), '#8a5a2c', [a * 0.27, 0, b * 0.27]]),
      ),
      [Q3(0.64, 0.16, 0.2), '#ffe08a'],
    ]),
  flag: () =>
    weld([
      [Q3(0.08, 1.7, 0.08), '#d9dde6', [0, 0.85, 0]],
      [Q3(0.6, 0.4, 0.05), '#8cf06a', [0.32, 1.45, 0]],
      [Q3(0.4, 0.12, 0.4), '#8a5a2c', [0, 0.06, 0]],
    ]),
  wave: () =>
    weld([[new THREE.RingGeometry(1.05, 1.6, 26, 1, H - 1.15, 2.3).rotateX(H), '#ffe9a8']]),
};
// A katana's blade: single-edged with a gentle curve (sori), the edge on -y (the side that leads a downward cut), an angled
// kissaki at the tip, and a pale wavy hamon along the edge. Length runs along +z from z0, the flat faces +-x, like blade().
function katanaBlade(len, w, th, z0) {
  const sori = 0.1,
    n = 14,
    cx = (t) => sori * t * t,
    hw = (t) => (w / 2) * (1 - 0.18 * t),
    shape = (inner) => {
      const q = new THREE.Shape();
      q.moveTo(-hw(0), 0);
      for (let i = 1; i <= n; i++) {
        const t = (i / n) * 0.86;
        q.lineTo(cx(t) - hw(t), t * len);
      }
      const tip = [cx(1) + hw(1) * 0.55, len];
      q.quadraticCurveTo(cx(0.95) - hw(0.95) * 0.7, 0.96 * len, ...tip);
      if (inner) {
        // the hamon: back down the blade along a wavy line a third of the way in from the edge
        for (let i = n; i >= 0; i--) {
          const t = (i / n) * 0.9;
          q.lineTo(cx(t) - hw(t) + w * (0.3 + 0.07 * Math.sin(t * 38)), t * len);
        }
      } else {
        q.lineTo(cx(0.92) + hw(0.92), 0.92 * len);
        for (let i = n; i >= 0; i--) {
          const t = (i / n) * 0.92;
          q.lineTo(cx(t) + hw(t), t * len);
        }
      }
      return q;
    },
    make = (inner, d) => {
      const g = new THREE.ExtrudeGeometry(shape(inner), {
        depth: d,
        bevelEnabled: true,
        bevelThickness: d * 0.5,
        bevelSize: Math.min(d * 0.5, w * 0.08),
        bevelSegments: 1,
        curveSegments: 6,
      });
      g.translate(0, 0, -d / 2);
      g.rotateX(H);
      g.rotateZ(H);
      g.translate(0, 0, z0);
      return g;
    };
  return [
    [make(false, th), '#9fb0c0'],
    [make(true, th * 1.18), '#f2f6fa'],
  ];
}
export const katana = () =>
  weld([
    // tsuka: a long hilt, pale ray skin under a dark cord wrapped in crossing turns, a dark pommel cap with a red tassel
    [c(0.029, 0.031, 0.4, 12), '#e6dcc4', [0, 0, 0.47], [H, 0, 0]],
    ...Array.from({ length: 8 }, (_, i) => [
      new THREE.TorusGeometry(0.03, 0.0085, 5, 14),
      '#1c1a2e',
      [0, 0, 0.3 + i * 0.048],
      [0, i % 2 ? 0.55 : -0.55, 0],
    ]),
    [c(0.034, 0.03, 0.035, 12), '#2a2530', [0, 0, 0.26], [H, 0, 0]],
    [s(0.016), '#c9a24a', [0, 0, 0.24]],
    [k(0.02, 0.09, 6), '#c22d3c', [0, -0.03, 0.22], [2.6, 0, 0]],
    // seppa and tsuba: a round dark guard with a gold rim between two thin gold washers
    [c(0.045, 0.045, 0.008, 14), '#c9a24a', [0, 0, 0.67], [H, 0, 0]],
    [c(0.082, 0.082, 0.016, 20), '#2a2530', [0, 0, 0.68], [H, 0, 0]],
    [new THREE.TorusGeometry(0.082, 0.007, 5, 24), '#c9a24a', [0, 0, 0.68]],
    [c(0.045, 0.045, 0.008, 14), '#c9a24a', [0, 0, 0.692], [H, 0, 0]],
    // habaki: the gold collar where the blade leaves the guard
    [new THREE.BoxGeometry(0.03, 0.062, 0.045), '#d8a640', [0, 0.004, 0.716]],
    ...katanaBlade(1.42, 0.06, 0.014, 0.696),
  ]);
// weapons that can be found; z points away from the hand, the grip is at z .5
const grip = (l, col = '#4a2f2a', z = 0.5) => [c(0.036, 0.036, l, 8), col, [0, 0, z], [H, 0, 0]];
export const WEAPON = {
  numbertwo: () =>
    weld([
      [c(0.035, 0.04, 0.85, 8), '#7a5a38', [0, 0, 0.7], [H, 0, 0]],
      [t(0.2, 0.045, 6), '#8a6a3f', [0, 0, 1.18], [H, 0, 0]],
      [s(0.17), '#6b4423', [0, 0.02, 1.18], [0, 0, 0], [1, 0.55, 1]],
      [s(0.13), '#7d5230', [0, 0.12, 1.18], [0, 0, 0], [1, 0.6, 1]],
      [s(0.09), '#8c5e38', [0, 0.2, 1.18], [0, 0, 0], [1, 0.7, 1]],
      [k(0.05, 0.12, 6), '#8c5e38', [0, 0.31, 1.18]],
      [s(0.025), '#18141c', [0.12, 0.32, 1.28]],
      [s(0.025), '#18141c', [-0.1, 0.36, 1.12]],
      [s(0.07), '#d8a640', [0, 0, 0.26]],
    ]),
  chopped: () =>
    weld([
      [c(0.04, 0.046, 2, 8), '#6b4a30', [0, 0, 1], [H, 0, 0]],
      [c(0.075, 0.075, 0.22, 8), '#d8a640', [0, 0, 1.8], [H, 0, 0]],
      [
        new THREE.CylinderGeometry(0.62, 0.62, 0.07, 20, 1, false, 0, Math.PI),
        '#aab3c0',
        [0, 0, 1.8],
        [0, 0, 0],
        [1, 1, 0.9],
      ],
      [
        new THREE.CylinderGeometry(0.62, 0.62, 0.07, 20, 1, false, 0, Math.PI),
        '#aab3c0',
        [0, 0, 1.8],
        [0, Math.PI, 0],
        [1, 1, 0.9],
      ],
      [
        new THREE.CylinderGeometry(0.5, 0.5, 0.09, 20, 1, false, 0, Math.PI),
        '#e6edf0',
        [0.04, 0, 1.8],
        [0, 0, 0],
        [1, 1, 0.7],
      ],
      [
        new THREE.CylinderGeometry(0.5, 0.5, 0.09, 20, 1, false, 0, Math.PI),
        '#e6edf0',
        [-0.04, 0, 1.8],
        [0, Math.PI, 0],
        [1, 1, 0.7],
      ],
      [k(0.06, 0.18, 6), '#aab3c0', [0, 0, 2.08], [H, 0, 0]],
      [s(0.08), '#d8a640', [0, 0, -0.02]],
    ]),
  clingy: () =>
    weld([
      [RB(0.12, 0.18, 0.22, 0.03), '#2c2f3a', [0, -0.14, 0.45]],
      [RB(0.22, 0.24, 0.6, 0.06), '#3a3d4c', [0, 0, 0.7]],
      [c(0.075, 0.095, 0.42, 10), '#6bd36b', [0, 0, 1.12], [H, 0, 0]],
      [t(0.1, 0.028), '#d8a640', [0, 0, 1.34]],
      [s(0.2, 12, 10), '#8cf06a', [0, 0.26, 0.62]],
      [c(0.07, 0.07, 0.07, 8), '#d8a640', [0, 0.45, 0.62]],
      [s(0.05), '#c8ff8a', [0, -0.05, 1.4]],
      [s(0.035), '#c8ff8a', [0.04, -0.18, 1.38]],
      [s(0.07, 8, 6), '#18141c', [0, 0.04, 0.99]],
    ]),
  skillet: () =>
    weld([
      [c(0.03, 0.04, 0.9, 8), '#3a2a22', [0, 0, 0.62], [H, 0, 0]],
      [s(0.04), '#18141c', [0, 0, 0.14]],
      [c(0.44, 0.4, 0.09, 22), '#2a2a32', [0, 0, 1.3]],
      [t(0.43, 0.035, 6.28), '#4a4a56', [0, 0.05, 1.3], [H, 0, 0]],
      [c(0.36, 0.36, 0.02, 22), '#3c3c48', [0, 0.05, 1.3]],
      [c(0.17, 0.17, 0.018, 14), '#fff6df', [0.04, 0.065, 1.34]],
      [s(0.075), '#ffc24a', [0.04, 0.07, 1.34], [0, 0, 0], [1, 0.45, 1]],
      [RB(0.07, 0.05, 0.18, 0.02), '#d8a640', [0, 0, 0.98]],
    ]),
  comeback: () =>
    weld([
      grip(0.26, '#5a3b28', 0.22),
      [new THREE.TorusGeometry(0.5, 0.095, 6, 18, 2.1), '#c98a4a', [0, 0, 0.62], [H, 0, 0]],
      [new THREE.TorusGeometry(0.5, 0.1, 6, 18, 0.55), '#ffd97a', [0, 0, 0.62], [H, 0, 0]],
      [s(0.105), '#d94b3c', [0.5, 0, 0.62]],
      [s(0.105), '#d94b3c', [-0.253, 0, 1.05]],
      [s(0.05), '#ffd97a', [0.2, 0.1, 0.95]],
    ]),
  spear: () =>
    weld([
      [c(0.03, 0.034, 2.3, 8), '#7b5a38', [0, 0, 0.95], [H, 0, 0]],
      [blade(0.55, 0.12, 0.03, 0.4), '#e8e2cc', [0, 0, 2.15]],
      [c(0.06, 0.06, 0.12, 8), '#d8a640', [0, 0, 2.1], [H, 0, 0]],
      [k(0.05, 0.2, 5), '#b5352b', [0, -0.07, 1.9], [H, 0, 0]],
    ]),
  buckler: () =>
    weld([
      grip(0.3, '#5a3b28', 0.4),
      [RB(0.1, 0.1, 0.08, 0.02), '#d8a640', [0, 0, 0.67]],
      [blade(1.05, 0.1, 0.025, 0.3), '#e6edf0', [0, 0, 0.69]],
      [c(0.4, 0.4, 0.06, 16), '#aab4c2', [0, 0.0, 0.34], [0, 0, H]],
      [c(0.12, 0.12, 0.1, 10), '#d8a640', [0.05, 0.0, 0.34], [0, 0, H]],
    ]),
  cleaver: () =>
    weld([
      grip(0.34, '#4a2f2a', 0.45),
      [RB(0.11, 0.08, 0.12, 0.02), '#5a4a44', [0, 0, 0.67]],
      [RB(0.07, 0.5, 0.8, 0.03), '#a9b0ba', [0, 0.0, 1.1]],
      [RB(0.08, 0.12, 0.78, 0.02), '#d9dde6', [0, 0.2, 1.1]],
      [c(0.035, 0.035, 0.12, 6), '#2b2224', [0, 0, 0.8], [0, 0, H]],
    ]),
  slingstaff: () =>
    weld([
      [c(0.034, 0.04, 1.7, 8), '#6b4a30', [0, 0.1, 0.5]],
      [t(0.17, 0.03, 6), '#8a6a3f', [0, 0.98, 0.5], [0, 0, 0]],
      [s(0.11, 10, 8), '#b7a68a', [0, 1.0, 0.5]],
      [c(0.012, 0.012, 0.55, 4), '#e6dcc0', [0.0, 0.78, 0.5], [0, 0, H * 0.6]],
    ]),
  sickle: () =>
    weld([
      grip(0.4, '#3a3040', 0.45),
      [lock(0.17, 0.8, 0.5), '#dfe4ee', [0, 0, 0.95], [H, 0, H], [0.3, 1, 1]],
      [s(0.08), '#a9b0ba', [0, 0, 0.7]],
      ...[0, 1, 2, 3, 4].map((i) => [
        t(0.045, 0.014, 5),
        '#8f98a8',
        [0, -0.03 * i, 0.18 - 0.13 * i],
        [i % 2 ? H : 0, 0, 0],
      ]),
    ]),
  tonfa: () =>
    weld([
      [c(0.04, 0.04, 0.58, 8), '#a45a26', [0, 0, 0.62], [H, 0, 0]],
      [RB(0.06, 0.14, 0.14, 0.02), '#e8a05a', [0, -0.1, 0.4]],
      [c(0.04, 0.045, 0.28, 8), '#e8a05a', [0, -0.1, 0.4], [0, 0, 0]],
      [s(0.05), '#d8a640', [0, 0, 0.92]],
    ]),
  hornbow: () =>
    weld([
      [t(0.62, 0.04, 2.1), '#e6d6a8', [0, 0, 0.55], [0, -H, -1.05]],
      [c(0.035, 0.035, 0.18, 8), '#4a2f2a', [0, 0, 0.5]],
      [c(0.008, 0.008, 1.12, 4), '#f1ead8', [0, 0, 0.27]],
      [k(0.04, 0.14, 5), '#a9b0ba', [0, 0, 0.7], [H, 0, 0]],
      [k(0.06, 0.2, 5), '#d8c8a0', [0, 0.04, 1.1], [H, 0, 0]],
    ]),
  censer: () =>
    weld([
      grip(0.5, '#4a2f2a', 0.35),
      [c(0.05, 0.05, 0.06, 8), '#d8a640', [0, 0, 0.62], [H, 0, 0]],
      ...[0, 1, 2, 3].map((i) => [s(0.05), '#8f98a8', [0, -0.04 * i, 0.7 + 0.1 * i]]),
      [s(0.2, 12, 10), '#b8903a', [0, -0.12, 1.25]],
      [c(0.12, 0.18, 0.08, 10), '#d8a640', [0, -0.12, 1.4], [H, 0, 0]],
      [s(0.09, 8, 6), '#9fd86a', [0, -0.12, 1.25]],
      ...[0, 1, 2, 3, 4].map((i) => [
        k(0.03, 0.09, 4),
        '#5a4a30',
        [Math.sin(i * 1.26) * 0.2, -0.12 + Math.cos(i * 1.26) * 0.2, 1.25],
        [0, 0, 0],
      ]),
    ]),
  daggers: () =>
    weld([
      grip(0.24, '#5a2230'),
      [RB(0.2, 0.05, 0.05, 0.02), '#d8a640', [0, 0, 0.62]],
      [blade(0.62, 0.12, 0.025, 0.35), '#e6edf0', [0, 0, 0.63]],
      [blade(0.4, 0.05, 0.035, 0.2), '#c22d3c', [0, 0, 0.65]],
    ]),
  katana,
  scythe: () =>
    weld([
      [c(0.035, 0.04, 2.1, 8), '#3a2f3a', [0, 0, 0.95], [H, 0, 0]],
      [lock(0.2, 1.45, 0.75), '#cfd2e0', [-0.6, 0, 1.78], [H, 0, H], [0.3, 1, 1]],
      [s(0.1), '#a468e0', [0, 0, 1.92]],
      [RB(0.16, 0.14, 0.2, 0.04), '#5a4a66', [0, 0, 1.86]],
    ]),
  hammer: () =>
    weld([
      [c(0.05, 0.05, 1.5, 8), '#5a3b28', [0, 0, 0.85], [H, 0, 0]],
      [c(0.36, 0.42, 0.78, 14), '#d8a640', [0, 0, 1.6], [0, 0, H]],
      [c(0.44, 0.44, 0.1, 14), '#8a5a2c', [0.37, 0, 1.6], [0, 0, H]],
      [c(0.38, 0.38, 0.1, 14), '#8a5a2c', [-0.37, 0, 1.6], [0, 0, H]],
      [s(0.11), '#fff1c2', [0, 0.42, 1.6]],
    ]),
  halberd: () =>
    weld([
      [c(0.032, 0.032, 2.2, 8), '#3f5a72', [0, 0, 0.85], [H, 0, 0]],
      [blade(0.62, 0.13, 0.03, 0.4), '#dff4ff', [0, 0, 1.9]],
      [
        new THREE.CylinderGeometry(0.44, 0.44, 0.05, 18, 1, false, 0, Math.PI),
        '#a8d8ee',
        [0.02, 0, 1.62],
        [0, 0, 0],
        [1, 1, 0.9],
      ],
      [k(0.08, 0.36, 6), '#dff4ff', [-0.18, 0, 1.62], [0, 0, H]],
      [c(0.06, 0.06, 0.2, 8), '#d8a640', [0, 0, 1.62], [H, 0, 0]],
    ]),
  fan: () =>
    weld([
      grip(0.22, '#3a3040', 0.38),
      [
        new THREE.CylinderGeometry(0.68, 0.68, 0.014, 18, 1, false, -0.95, 1.9),
        '#e4ece4',
        [0, 0, 0.5],
      ],
      [new THREE.CylinderGeometry(0.7, 0.7, 0.02, 18, 1, true, -0.95, 1.9), '#5fc9b4', [0, 0, 0.5]],
      ...[-0.95, -0.57, -0.19, 0.19, 0.57, 0.95].map((a) => [
        RB(0.025, 0.02, 0.7, 0.01),
        '#3a3040',
        [Math.sin(a) * 0.35, 0.01, 0.5 + Math.cos(a) * 0.35],
        [0, a, 0],
      ]),
    ]),
  whip: () =>
    weld([
      grip(0.34, '#4a5a2a'),
      ...[...Array(13)].map((_, i) => [
        s(0.055 - 0.0028 * i, 8, 6),
        i % 2 ? '#7fa03a' : '#b6d04a',
        [Math.sin(i * 0.75) * 0.16 * (i / 8), -0.05 * i * 0.4, 0.72 + i * 0.115],
      ]),
      [k(0.05, 0.2, 4), '#e8f0c0', [0.16, -0.27, 2.25], [H, 0, 0]],
    ]),
  moonblade: () =>
    weld([
      grip(0.42, '#24304a', 0.47),
      [t(0.2, 0.045, 4.2), '#d9dde6', [0, 0, 0.78], [H, 0, 2.1]],
      [blade(1.6, 0.25, 0.045, 0.36), '#a9d6ff', [0, 0, 0.74]],
      [blade(1.3, 0.09, 0.06, 0.3), '#f2fbff', [0, 0, 0.76]],
    ]),
  staff: () =>
    weld([
      [c(0.035, 0.05, 1.8, 8), '#6b4a30', [0, 0.15, 0.5]],
      ...[0, 1, 2, 3].map((i) => [
        lock(0.05, 0.4, 0.3),
        '#8a6a3f',
        [Math.sin(i * H) * 0.12, 1.15, 0.5 + Math.cos(i * H) * 0.12],
        [0.35 * Math.cos(i * H), i, -0.35 * Math.sin(i * H)],
      ]),
      [s(0.13, 12, 10), '#b6e04a', [0, 1.16, 0.5]],
      ...[0, 1, 2, 3, 4].map((i) => [
        k(0.035, 0.16, 5),
        '#4f6a2a',
        [0.05 * (i % 2 ? 1 : -1), 0.1 + i * 0.18, 0.5],
        [0, 0, (i % 2 ? -1 : 1) * H],
      ]),
    ]),
  crossbow: () =>
    weld([
      [RB(0.13, 0.14, 0.85, 0.04), '#6d4630', [0, 0.03, 0.75]],
      [t(0.55, 0.04, 1.9), '#8f98a8', [0, 0.08, 0.62], [-H, 0, 0.62]],
      [c(0.01, 0.01, 0.9, 4), '#f1ead8', [0, 0.08, 0.8], [0, 0, H]],
      [c(0.03, 0.03, 0.7, 6), '#dfe6ee', [0, 0.13, 0.95], [H, 0, 0]],
      [RB(0.06, 0.22, 0.09, 0.02), '#4a2f2a', [0, -0.1, 0.5]],
    ]),
  rapier: () =>
    weld([
      grip(0.3, '#6a1f2a', 0.46),
      [s(0.06), '#d8a640', [0, 0, 0.28]],
      [t(0.15, 0.022), '#d8a640', [0, 0, 0.68]],
      [t(0.1, 0.018), '#d8a640', [0, 0, 0.72], [0, H, 0]],
      [blade(1.75, 0.05, 0.022, 0.22), '#eef2f6', [0, 0, 0.72]],
      [blade(1.6, 0.015, 0.03, 0.2), '#ffd97a', [0, 0, 0.74]],
    ]),
  gauntlets: () =>
    weld([
      [RB(0.26, 0.24, 0.32, 0.06), '#4a3a3a', [0, 0, 0.5]],
      [RB(0.3, 0.1, 0.2, 0.03), '#d8a640', [0, 0.1, 0.62]],
      [c(0.04, 0.04, 0.3, 6), '#ff7a2a', [0, 0, 0.7], [0, 0, H]],
      ...[-0.1, 0, 0.1].map((x) => [k(0.035, 0.12, 5), '#ff9a3a', [x, 0, 0.78], [H, 0, 0]]),
      [k(0.1, 0.34, 6), '#ff9a3a', [0, 0.22, 0.45]],
      [k(0.06, 0.24, 6), '#ffd27a', [0.1, 0.2, 0.55]],
      [c(0.15, 0.17, 0.14, 10), '#d8a640', [0, 0, 0.3], [H, 0, 0]],
    ]),
  lanterns: () =>
    weld([
      grip(0.2, '#3a3040', 0.34),
      ...[
        [0.3, '#8fe0ff'],
        [0.8, '#9ee86a'],
      ].flatMap(([z, g]) => [
        [c(0.012, 0.012, 0.42, 4), '#8f98a8', [0, -0.21, z]],
        [k(0.12, 0.1, 6), '#d8a640', [0, -0.45, z]],
        [c(0.1, 0.13, 0.26, 6), '#3a3040', [0, -0.62, z]],
        [s(0.085, 10, 8), g, [0, -0.62, z]],
        [c(0.14, 0.1, 0.04, 6), '#d8a640', [0, -0.76, z]],
        [t(0.12, 0.014), '#d8a640', [0, -0.52, z], [H, 0, 0]],
      ]),
    ]),
  glaive: () =>
    weld([
      [c(0.032, 0.036, 2.1, 8), '#5a3b28', [0, 0, 0.95], [H, 0, 0]],
      [blade(1.05, 0.34, 0.04, 0.55), '#e6edf0', [0, 0, 1.95]],
      [blade(0.8, 0.1, 0.05, 0.4), '#f6e7b0', [0, 0, 1.97]],
      [c(0.065, 0.065, 0.14, 8), '#d8a640', [0, 0, 1.84], [H, 0, 0]],
      [c(0.04, 0.11, 0.22, 10), '#d8a640', [0, -0.2, 1.75]],
      [s(0.04), '#fff1c2', [0, -0.33, 1.75]],
      [s(0.07), '#d8a640', [0, 0, -0.12]],
    ]),
  idolbreaker: () =>
    weld([
      grip(0.45, '#2a1a14', 0.45),
      [s(0.1), '#d8a640', [0, 0, 0.18]],
      [RB(0.62, 0.11, 0.12, 0.03), '#d8a640', [0, 0, 0.72]],
      [s(0.07), '#ffb347', [0, 0, 0.72]],
      [blade(1.95, 0.36, 0.065, 0.42), '#8a7d72', [0, 0, 0.78]],
      [blade(1.65, 0.1, 0.08, 0.3), '#ffb347', [0, 0, 0.8]],
      ...[0, 1, 2, 3].map((i) => [s(0.045), '#ffd27a', [0, 0.04, 1.05 + i * 0.34]]),
    ]),
  ribbons: () =>
    weld([
      grip(0.3, '#4a2030', 0.4),
      [s(0.07), '#d8a640', [0, 0, 0.22]],
      ...[-1, 0, 1].flatMap((j) =>
        [...Array(10)].map((_, i) => [
          s(0.05 - 0.0036 * i, 8, 6),
          j ? (j > 0 ? '#ffd0e4' : '#c63a7a') : '#ff6fa8',
          [j * i * 0.05, Math.sin(i * 0.6 + j) * 0.06 - 0.03 * i * 0.3, 0.6 + i * 0.15],
        ]),
      ),
      ...[-1, 0, 1].map((j) => [k(0.04, 0.18, 4), '#fff1f6', [j * 0.47, -0.08, 2.06], [H, 0, 0]]),
    ]),
  eclipse: () =>
    weld([
      [RB(0.06, 0.14, 0.22, 0.02), '#2a2040', [0, 0.08, 0.55]],
      [t(0.8, 0.045, 2.2), '#4a3a6e', [0, 0.08, 0.62], [-H, 0, 0.47]],
      [t(0.8, 0.012, 2.2), '#b28cff', [0, 0.08, 0.62], [-H, 0, 0.47]],
      [c(0.008, 0.008, 1.43, 4), '#f1ead8', [0, 0.08, 0.98], [0, 0, H]],
      [t(0.13, 0.03), '#fff1c2', [0, 0.08, 1.4], [0, H, 0]],
      [s(0.08, 10, 8), '#b28cff', [0, 0.08, 1.4]],
      [s(0.06), '#d8a640', [0, 0.08, 0.62]],
    ]),
  encore: () =>
    weld([
      grip(0.36, '#2a3a5a', 0.46),
      [s(0.06), '#9fd0ff', [0, 0, 0.26]],
      [RB(0.34, 0.06, 0.09, 0.02), '#c9d4e6', [0, 0, 0.7]],
      [blade(1.55, 0.2, 0.03, 0.3), '#eaf4ff', [0, 0, 0.74]],
      [blade(1.55, 0.16, 0.02, 0.3), '#9fd0ff', [0.07, 0, 0.78]],
      [blade(1.3, 0.06, 0.04, 0.25), '#ffffff', [0, 0, 0.77]],
    ]),
  megaphone: () =>
    weld([
      grip(0.34, '#2a2630', 0.42),
      [RB(0.08, 0.12, 0.2, 0.02), '#3a3640', [0, -0.06, 0.62]],
      [c(0.07, 0.07, 0.5, 10), '#f4f0e6', [0, 0, 0.95], [H, 0, 0]],
      [c(0.34, 0.07, 0.8, 16), '#e8503c', [0, 0, 1.4], [H, 0, 0]],
      [c(0.35, 0.35, 0.05, 16), '#f4f0e6', [0, 0, 1.82], [H, 0, 0]],
      [c(0.31, 0.31, 0.04, 16), '#ffd24a', [0, 0, 1.6], [H, 0, 0]],
      [s(0.05), '#ffd24a', [0, 0.1, 0.55]],
    ]),
  peel: () =>
    weld([
      [t(0.34, 0.075, 2.6), '#ffd93a', [0, 0, 0.6], [0, 0, H - 1.3]],
      [t(0.34, 0.045, 2.4), '#fff08a', [0, 0, 0.6], [0, 0, H - 1.2]],
      [s(0.05), '#5a3b1a', [Math.cos(H - 1.3) * 0.34, Math.sin(H - 1.3) * 0.34, 0.6]],
      [s(0.05), '#5a3b1a', [Math.cos(H + 1.3) * 0.34, Math.sin(H + 1.3) * 0.34, 0.6]],
      [k(0.07, 0.3, 5), '#f2c728', [0.12, -0.2, 0.6], [0, 0, -0.5]],
      [k(0.07, 0.26, 5), '#f2c728', [-0.12, -0.2, 0.6], [0, 0, 0.5]],
      [c(0.03, 0.03, 0.14, 6), '#7a5a2a', [0, 0.4, 0.6]],
    ]),
  door: () =>
    weld([
      grip(0.3, '#3a2a20', 0.3),
      [RB(0.1, 0.84, 1.5, 0.03), '#8a5a2c', [0, 0, 1.05]],
      ...[0.6, 1.5].map((z) => [RB(0.14, 0.5, 0.55, 0.02), '#6e4421', [0, 0.17, z + 0.05]]),
      ...[0.5, 1.05, 1.6].map((z) => [RB(0.15, 0.86, 0.09, 0.02), '#3a3a46', [0, 0, z]]),
      [s(0.07), '#d8a640', [0.08, -0.2, 0.55]],
      [s(0.035), '#d8a640', [0.1, -0.2, 0.67]],
      ...[0.5, 1.6].map((z) => [s(0.045), '#8f98a8', [0.09, 0.32, z]]),
    ]),
  wheel: () =>
    weld([
      grip(0.9, '#d9cfb4', 0.45),
      [c(0.5, 0.5, 0.14, 18), '#f0e6cc', [0, 0, 1.15], [0, 0, H]],
      [c(0.52, 0.52, 0.04, 18), '#cfc2a0', [0.09, 0, 1.15], [0, 0, H]],
      [s(0.13), '#8a7d62', [0, 0, 1.15]],
      ...[0, 1, 2].map((i) => [
        c(0.03, 0.03, 0.95, 5),
        '#cfc2a0',
        [0.08, 0, 1.15],
        [i * 1.05, 0, H],
      ]),
      ...[...Array(10)].map((_, i) => {
        const a = (i / 10) * TAU;
        return [
          k(0.075, 0.3, 5),
          '#fff1c2',
          [0, Math.sin(a) * 0.58, 1.15 + Math.cos(a) * 0.58],
          [H - a, 0, 0],
        ];
      }),
    ]),
  chicken: () =>
    weld([
      [c(0.03, 0.03, 0.45, 6), '#f08a2a', [0, 0, 0.5], [H, 0, 0]],
      ...[-1, 1].map((d) => [k(0.06, 0.14, 4), '#f08a2a', [d * 0.05, 0, 0.25], [H, 0, d * 0.3]]),
      [s(0.25, 16, 12), '#ffd93a', [0, 0, 1.05], [0, 0, 0], [0.9, 0.9, 1.4]],
      ...[-1, 1].map((d) => [
        s(0.13),
        '#f2c728',
        [d * 0.22, -0.02, 1.02],
        [0, 0, 0],
        [0.3, 1, 1.3],
      ]),
      [c(0.065, 0.09, 0.4, 8), '#ffd93a', [0, 0.14, 1.5], [H * 0.7, 0, 0]],
      [s(0.13), '#ffd93a', [0, 0.22, 1.78]],
      [k(0.05, 0.16, 5), '#f08a2a', [0, 0.2, 1.98], [H, 0, 0]],
      [s(0.045), '#e63a3a', [0, 0.1, 1.9]],
      [s(0.05), '#e63a3a', [0, 0.37, 1.76]],
      ...[-1, 1].map((d) => [s(0.03), '#222', [d * 0.08, 0.27, 1.88]]),
      [k(0.1, 0.3, 5), '#ffd93a', [0, 0.04, 0.7], [-H * 0.9, 0, 0]],
    ]),
};
// Free CC0 weapon models (Quaternius, KayKit; docs/CREDITS.md), baked to vertex colours by tools/bake_weapons.py, replace the code-built ones where they fit.
// Same frame as the builders (z away from the hand, grip at z .5). If the file is missing the builders above are used.
// weapons whose code-built model is better than the baked one (the baked katana was a straight generic sword)
const CODE_BUILT = new Set(['katana']);
const WB = await fetch('assets/weapons.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
if (WB) {
  const b64 = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer),
    made = {},
    A = V(),
    B = V(),
    Cc = V(),
    col = new THREE.Color();
  for (const id of Object.keys(WB)) {
    const code = WEAPON[id];
    if (!code || CODE_BUILT.has(id)) continue;
    WEAPON[id] = () => {
      if (made[id]) return made[id];
      try {
        const d = WB[id],
          u = b64(d.p, Int16Array),
          ix = b64(d.i, Uint16Array),
          tc = b64(d.c, Uint8Array),
          n = ix.length,
          P = new Float32Array(n * 3),
          N = new Float32Array(n * 3),
          C = new Float32Array(n * 3);
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 3; k++) P[i * 3 + k] = (u[ix[i] * 3 + k] / 32767) * d.scale;
        for (let t = 0; t < n; t += 3) {
          A.fromArray(P, t * 3);
          B.fromArray(P, t * 3 + 3).sub(A);
          Cc.fromArray(P, t * 3 + 6).sub(A);
          B.cross(Cc).normalize();
          col.setRGB(tc[t] / 255, tc[t + 1] / 255, tc[t + 2] / 255, THREE.SRGBColorSpace);
          for (let k = 0; k < 3; k++) {
            B.toArray(N, (t + k) * 3);
            col.toArray(C, (t + k) * 3);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        const o = piece([g, '#fff']);
        o.setAttribute('color', new THREE.BufferAttribute(C, 3));
        return (made[id] = o);
      } catch (e) {
        console.warn('weapon model', id, e);
        return code();
      }
    };
  }
}
// The weapons modelled for the game (tools/blender/build_arsenal.py -> assets/arsenal.json) replace whatever stood in for them.
// Smooth-shaded, with occlusion painted in; same frame as the builders. BOW carries what a drawn bow needs (moveSets.js).
export let BOW = null;
/** a hero's own weapon as modelled for their Blender figure, or null: own('juno') */
export let own = () => null;
const unpack = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer),
  tint = new THREE.Color();
/** a mesh packed by tools/blender/arsenal_bake.py (arsenal.json, chests.json) as geometry for paint and ink */
export function decode(d) {
  const p = Float32Array.from(unpack(d.p, Int16Array), (x) => (x / 32767) * d.scale),
    n = Float32Array.from(unpack(d.n, Int8Array), (x) => x / 127),
    c = unpack(d.c, Uint8Array),
    C = new Float32Array(c.length),
    on = new Float32Array(n.length),
    sum = new Map(),
    key = (i) =>
      Math.round(p[i] * 999) + '|' + Math.round(p[i + 1] * 999) + '|' + Math.round(p[i + 2] * 999);
  for (let i = 0; i < c.length; i += 3) {
    tint.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace).toArray(C, i);
    const k = key(i),
      v = sum.get(k) || sum.set(k, [0, 0, 0]).get(k);
    for (let j = 0; j < 3; j++) v[j] += n[i + j];
  }
  for (let i = 0; i < n.length; i += 3) {
    const v = sum.get(key(i)),
      l = Math.hypot(...v);
    for (let j = 0; j < 3; j++) on[i + j] = l > 0.01 ? v[j] / l : n[i + j]; // one normal per point, so the ink outline stays closed
  }
  const g = new THREE.BufferGeometry(),
    set = (name, a) => g.setAttribute(name, new THREE.BufferAttribute(a, 3));
  set('position', p);
  set('normal', n);
  set('color', C);
  set('on', on);
  g.setIndex(new THREE.BufferAttribute(unpack(d.i, Uint16Array), 1));
  return g.toNonIndexed();
}
const ARS = await fetch('assets/arsenal.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
if (ARS) {
  const made = {},
    build = (id) => (made[id] ||= decode(ARS[id]));
  for (const id of Object.keys(ARS))
    if (!/^(own_|_bow|arrow)|_(bare|flat)$/.test(id)) WEAPON[id] = () => build(id); // <id>_b: its other half, for the left hand
  own = (id) => {
    const k = ARS[`own_${id}_bare`] ? `own_${id}_bare` : 'own_' + id; // a bow comes without its string
    return ARS[k] ? build(k) : null;
  };
  THROWN.peel = () => build('peel_flat');
  // spun flat, about its own middle
  THROWN.comeback = () =>
    build('comeback')
      .clone()
      .center()
      .rotateZ(Math.PI / 2);
  THROWN.arrow = () => build('arrow').clone().translate(0, 0, -0.5);
  BOW = {
    tips: ARS._bow.tips,
    kael: ARS._bow.kael,
    eclipse: ARS._bow.eclipse,
    bare: (id) => build(id + '_bare'),
    get arrow() {
      return build('arrow');
    },
    cord: weld([[new THREE.CylinderGeometry(0.0055, 0.0055, 1, 5), '#f7f1de', [0, 0.5, 0]]]),
  };
}
export const ARROW = () =>
  weld([
    [c(0.022, 0.022, 0.95, 6), '#7b5638', [0, 0, 0], [H, 0, 0]],
    [k(0.06, 0.2, 4), '#dfe6ee', [0, 0, 0.55], [H, 0, 0]],
    [RB(0.02, 0.16, 0.22, 0.005), '#b5352b', [0, 0, -0.4]],
    [RB(0.16, 0.02, 0.22, 0.005), '#f1ead8', [0, 0, -0.4]],
  ]);
