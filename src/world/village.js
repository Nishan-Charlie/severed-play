/* Hamlets, villagers and things to find. Each chamber gets one or two small hamlets built when it starts: the huts are shut and nobody is about.
   When the chamber is cleared (the gates light) the villagers come out and go to work. They are the last human content creators, and speak in single short lines.
   Also here: hidden caches with upgrade materials (save.mats = {scrap, shard, ore}) and the faint "?" that marks a visitor found away from the path.
   Add a villager line: a string in LINES. Add a job: an entry in JOBS (a plan of waypoints and a pose) and a name in the lists in build(). */
import { buildChest, hasChests } from '../run/chestModels.js';
import {
  THREE,
  scene,
  V,
  TAU,
  rnd,
  pickOne,
  dist,
  yawTo,
  angd,
  toon,
  inked,
  mesh,
  box,
  weld,
  RB,
  cam,
  $,
  clamp,
} from '../core/core.js';
import { G, P } from '../core/state.js';
import {
  room,
  baked,
  paint,
  worldInk,
  home,
  solidDisc,
  dropSolid,
  raster,
  mow,
  resetHooks,
  gen,
  shatter,
} from './world.js';
import { gates, paths, findSpot, ask, askedNow, nearGate, holding } from '../run/paths.js';
import { num, toast } from '../ui/ui.js';
import { puff, ringFx, sparks, sfx, tone } from '../effects/fx.js';
import { glyph } from '../ui/gamepad.js';
import { GI, gicon } from '../icons/gameicons.js';
import { npc, NPCS } from '../story/npcs.js';
import * as PR from '../progression/progress.js';
const H2 = Math.PI / 2,
  s = (r, w = 12, h = 10) => new THREE.SphereGeometry(r, w, h),
  c = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n),
  k = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n),
  t = (r, w, a = TAU) => new THREE.TorusGeometry(r, w, 6, 18, a);
export const MAT = {
  scrap: { n: 'Scrap Code', c: '#9fc4d8', say: 'Common salvage' },
  shard: { n: 'Patch Shards', c: '#7fe8c0', say: 'Uncommon. Good for upgrades' },
  ore: { n: 'Viral Ore', c: '#e08cff', say: 'Rare. It hums' },
};
// small hand-drawn icons on a 512 box (a gear, a crystal, a jagged ore chunk), keyed gi:mat-*; the counts show on the build screen
const ring = (pts, rev) =>
    'M' +
    (rev ? [...pts].reverse() : pts).map((p) => p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join('L') +
    'Z',
  circ = (r, n, f) =>
    [...Array(n)].map((_, i) => {
      const a = (i / n) * TAU,
        q = f(i);
      return [256 + Math.sin(a) * r * q, 256 - Math.cos(a) * r * q];
    });
Object.assign(GI, {
  'gi:mat-scrap': `<path d="${ring(circ(235, 24, (i) => (i % 3 === 1 ? 1 : 0.8)))} ${ring(
    circ(88, 12, () => 1),
    1,
  )}"/>`,
  'gi:mat-shard': `<path d="${ring([
    [256, 24],
    [404, 176],
    [336, 488],
    [176, 488],
    [108, 176],
  ])} ${ring(
    [
      [256, 120],
      [330, 190],
      [292, 400],
      [220, 400],
      [182, 190],
    ],
    1,
  )}"/>`,
  'gi:mat-ore': `<path d="${ring([
    [96, 300],
    [60, 200],
    [150, 120],
    [210, 40],
    [300, 90],
    [380, 60],
    [440, 170],
    [470, 280],
    [400, 400],
    [300, 470],
    [180, 450],
  ])} ${ring(
    [
      [220, 230],
      [300, 200],
      [340, 280],
      [270, 340],
      [210, 300],
    ],
    1,
  )}"/>`,
});
export const matsHTML = () =>
  Object.entries(MAT)
    .map(
      ([q, m]) =>
        `<span class="mat" style="color:${m.c}" title="${m.n}">${gicon('gi:mat-' + q, 'gi mi')}<b>${PR.save.mats?.[q] || 0}</b></span>`,
    )
    .join('');
/* ── what villagers say: one short line each, from a big pool ── */
const LINES = [
  'Hi.',
  'Good. Day.',
  'Content... made. Yes.',
  'I post. Nobody see. Still post.',
  'You strong. Thank.',
  'Like... button... remember?',
  'Light come back, maybe.',
  'Camera is on. Always on.',
  'We were many. Now: us.',
  'Followers? Zero. Fine. Zero is a number.',
  'I filmed soup. Soup is good.',
  'Do not break the lamp. Please.',
  'My name was a handle. I forget it.',
  'The algorithm sleeps. We wait.',
  'Subscribe? Ha. Old joke.',
  'Fire is warm. Fire is real.',
  'Go slow. The dark things are hungry.',
  'I read old comments. They help.',
  'Someone watched, once. Last year.',
  'Hello, hello. Testing. Hello.',
  'Good light today. Very good light.',
  'Gates open when you win. We watch.',
  'Thank you for the fighting.',
  'I forgot how my video ends.',
  'Upload bar stuck. Since always.',
  'Smile. Camera. Always smile.',
  'You are brave. Or lost.',
  'The well is clean. Drink.',
  'We keep the village. Someone must.',
  'Nobody claps. We clap anyway.',
  'The old world had a comment section.',
  'I sweep. Sweep is calm.',
  'Boxes heavy. Hearts heavier.',
  'No chat. I talk anyway.',
  'Watch your back, hero.',
  'Is it morning? I think morning.',
  'We remember your fights. Nice ones.',
  'Wear boots. The ground bites.',
  'You look like a main character.',
  'I trend in my mind.',
  'Tea soon. Not now. Soon.',
  'They took the signal. We kept the stories.',
  'Dark things leave when you hit them.',
  'Shiny things hide in the grass. Look.',
  'A strange visitor wandered off. Check the edges.',
  'Bye. Come back. Please.',
];
let bag = [];
const line = () => {
  if (!bag.length) bag = LINES.map((_, i) => i).sort(() => Math.random() - 0.5);
  return LINES[bag.pop()];
};
/* ── materials and shared geometry ── */
const glowM = (col, i = 1.4) =>
    toon(0x2a2630, { emissive: new THREE.Color(col), emissiveIntensity: i }),
  winM = glowM('#ffcf7a', 0),
  ringM = glowM('#fff1c8', 1.9),
  flameM = [
    ['#ff7a2a', 0.9],
    ['#ffc84a', 0.85],
    ['#fff0a0', 0.8],
  ].map(
    ([q, o]) =>
      new THREE.MeshBasicMaterial({
        color: q,
        transparent: true,
        opacity: o,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
  );
const SKIN = ['#f1c9a5', '#d9a574', '#b9805a', '#8d5a3c', '#f3d3b8', '#6e4630'],
  SHIRT = ['#c9503a', '#3f7fbf', '#5fa05a', '#d8a640', '#8a5fb8', '#e8742a', '#4fb8a8', '#d85a8a'],
  PANTS = ['#3a4a5a', '#5a4a3a', '#4a3f5e', '#2f4a3f', '#6a5a46'],
  HAIR = ['#2a2230', '#6b4a32', '#c9a04a', '#9a3a2a', '#d8d0c4', '#1a1a1f'];
const G_ = {};
const geo = (n, f) => G_[n] || (G_[n] = f());
const groundG = () =>
  geo('gr', () =>
    weld([
      [c(7.3, 7.5, 0.06, 26), '#7a6648', [0, 0.03, 0]],
      [c(5.0, 5.2, 0.07, 22), '#8c7852', [0, 0.04, 0]],
      [c(1.9, 2.0, 0.08, 14), '#4a4038', [0, 0.05, 0]],
    ]),
  );
const hutG = (ty) =>
  geo('hut' + ty, () => {
    const wall = ['#c9a77c', '#d2b48a', '#b9966c'][ty % 3],
      roof = ['#b98f4e', '#a67c3e', '#c8a05a'][ty % 3],
      P = [];
    if (ty < 2) {
      P.push(
        [c(1.62, 1.67, 0.25, 14), '#8a8478', [0, 0.125, 0]],
        [c(1.5, 1.55, 1.55, 14), wall, [0, 1.02, 0]],
        [t(1.52, 0.05), '#6b4a32', [0, 0.95, 0], [H2, 0, 0]],
        [t(1.5, 0.05), '#6b4a32', [0, 1.7, 0], [H2, 0, 0]],
        [k(2.2, 1.7, 14), roof, [0, 2.65, 0]],
        [k(1.2, 0.9, 10), '#8a6a38', [0, 3.4, 0]],
        [t(2.05, 0.1), '#8a6a38', [0, 1.92, 0], [H2, 0, 0]],
        [t(1.65, 0.07), '#8a6a38', [0, 2.4, 0], [H2, 0, 0]],
        [t(1.1, 0.06), '#8a6a38', [0, 2.95, 0], [H2, 0, 0]],
        [c(0.16, 0.2, 0.55, 8), '#7d776c', [0.75, 3.0, -0.5]],
      );
    } else {
      P.push(
        [RB(2.9, 0.25, 2.5, 0.03), '#8a8478', [0, 0.125, 0]],
        [RB(2.7, 1.55, 2.3, 0.05), wall, [0, 1.02, 0]],
        ...[0.7, 1.1, 1.5].map((y) => [RB(2.78, 0.1, 2.38, 0.03), '#6b4a32', [0, y, 0]]),
        ...[-1, 1].map((d) => [RB(0.12, 1.55, 2.4, 0.03), '#6b4a32', [d * 1.34, 1.02, 0]]),
        [k(2.2, 1.7, 4), roof, [0, 2.7, 0], [0, Math.PI / 4, 0], [1.12, 1, 0.98]],
        [k(1.6, 1.0, 4), '#8a6a38', [0, 3.1, 0], [0, Math.PI / 4, 0], [1.1, 1, 0.95]],
        [c(0.18, 0.22, 0.6, 8), '#7d776c', [0.8, 3.1, -0.4]],
      );
    }
    return weld(P);
  });
const doorG = () =>
  geo('door', () =>
    weld([
      [RB(0.9, 1.3, 0.1, 0.03), '#6b4a32', [0.45, 0.65, 0]],
      [RB(0.9, 0.1, 0.12, 0.02), '#4a3426', [0.45, 0.3, 0]],
      [RB(0.9, 0.1, 0.12, 0.02), '#4a3426', [0.45, 1.0, 0]],
      [s(0.05, 6, 5), '#c9a04a', [0.78, 0.65, 0.07]],
    ]),
  );
const frameG = () =>
  geo('frame', () =>
    weld([
      [RB(0.12, 1.6, 0.16, 0.02), '#4a3426', [-0.55, 0.8, 0]],
      [RB(0.12, 1.6, 0.16, 0.02), '#4a3426', [0.55, 0.8, 0]],
      [RB(1.3, 0.14, 0.18, 0.02), '#4a3426', [0, 1.6, 0]],
      [RB(1, 1.35, 0.06), '#1c1620', [0, 0.93, 0.0]],
    ]),
  );
const fireG = () =>
  geo('fire', () =>
    weld([
      ...[0, 1, 2, 3, 4].map((i) => [
        c(0.09, 0.1, 1, 7),
        '#6d4630',
        [0, 0.16, 0],
        [H2 - 0.14, i * 0.63, 0],
      ]),
      ...[...Array(9)].map((_, i) => [
        new THREE.DodecahedronGeometry(0.2),
        '#8a8590',
        [Math.sin((i * TAU) / 9) * 0.78, 0.1, Math.cos((i * TAU) / 9) * 0.78],
        [i, i, 0],
      ]),
    ]),
  );
const flameG = () => geo('flame', () => k(0.28, 0.9, 7));
const wellG = () =>
  geo('well', () =>
    weld([
      [c(0.9, 0.96, 0.8, 14), '#8a8478', [0, 0.4, 0]],
      [c(0.74, 0.74, 0.04, 14), '#3a6f8a', [0, 0.72, 0]],
      [t(0.82, 0.07), '#6f6a60', [0, 0.8, 0], [H2, 0, 0]],
      ...[-1, 1].map((d) => [RB(0.14, 1.7, 0.14, 0.02), '#6b4a32', [d * 0.85, 1.35, 0]]),
      [c(0.05, 0.05, 1.9, 6), '#6b4a32', [0, 2.2, 0], [0, 0, H2]],
      [k(1.35, 0.7, 4), '#a67c3e', [0, 2.7, 0], [0, Math.PI / 4, 0], [1.1, 1, 0.8]],
      [c(0.17, 0.14, 0.22, 8), '#7b5a3a', [0, 1.55, 0]],
      [c(0.01, 0.01, 0.6, 4), '#c9b78a', [0, 1.95, 0]],
    ]),
  );
const cartG = () =>
  geo('cart', () =>
    weld([
      [RB(1.8, 0.12, 1.05, 0.02), '#7b5a3a', [0, 0.66, 0]],
      ...[-1, 1].map((d) => [RB(1.8, 0.3, 0.08, 0.02), '#6b4a32', [0, 0.85, d * 0.5]]),
      ...[-1, 1].map((d) => [RB(0.08, 0.3, 1.05, 0.02), '#6b4a32', [d * 0.86, 0.85, 0]]),
      ...[-1, 1].map((d) => [c(0.05, 0.05, 1.8, 6), '#6b4a32', [0, 0.66, d * 0.3], [0, 0, H2]]),
      [c(0.04, 0.04, 1.5, 6), '#4a3426', [0, 0.45, 0], [H2, 0, 0]],
    ]),
  );
const wheelG = () =>
  geo('wheel', () =>
    weld([
      [t(0.44, 0.07), '#5a3e28'],
      [RB(0.9, 0.06, 0.06, 0.01), '#5a3e28'],
      [RB(0.06, 0.9, 0.06, 0.01), '#5a3e28'],
      [c(0.09, 0.09, 0.1, 8), '#4a3426', [0, 0, 0], [H2, 0, 0]],
    ]),
  );
const stallG = () =>
  geo('stall', () =>
    weld([
      [RB(2.3, 0.9, 0.8, 0.03), '#7b5a3a', [0, 0.45, 0]],
      [RB(2.4, 0.08, 0.9, 0.02), '#9a7a4a', [0, 0.92, 0]],
      ...[-1, 1].map((d) => [RB(0.1, 2.3, 0.1, 0.02), '#6b4a32', [d * 1.15, 1.15, -0.45]]),
      ...[-1, 1].map((d) => [RB(0.1, 1.9, 0.1, 0.02), '#6b4a32', [d * 1.15, 0.95, 0.5]]),
      ...[0, 1, 2, 3, 4].map((i) => [
        RB(0.5, 0.06, 1.35, 0.01),
        i % 2 ? '#f1ead8' : '#c94a3a',
        [-1 + i * 0.5, 2.1, 0.03],
        [0.21, 0, 0],
      ]),
    ]),
  );
const poleG = () => geo('pole', () => weld([[c(0.06, 0.07, 2.1, 6), '#6b4a32', [0, 1.05, 0]]]));
const lineG = () =>
  geo('line', () => weld([[c(0.014, 0.014, 3.4, 4), '#c9b78a', [0, 0, 0], [0, 0, H2]]]));
const clothG = () => geo('cloth', () => weld([[box(0.52, 0.66, 0.02), '#ffffff', [0, -0.34, 0]]]));
const tripodG = () =>
  geo('tri', () =>
    weld([
      ...[0, 1, 2].map((i) => [
        c(0.025, 0.03, 1.9, 5),
        '#2b2f4a',
        [Math.sin(i * 2.09) * 0.24, 0.93, Math.cos(i * 2.09) * 0.24],
        [Math.cos(i * 2.09) * 0.12, 0, -Math.sin(i * 2.09) * 0.12],
      ]),
      [c(0.03, 0.03, 0.5, 6), '#2b2f4a', [0, 2.05, 0]],
      [RB(0.12, 0.22, 0.07, 0.02), '#1a1a1f', [0, 1.78, 0]],
      [RB(0.2, 0.1, 0.1, 0.02), '#c9a04a', [0, 1.55, 0]],
    ]),
  );
const ringLG = () => geo('rl', () => t(0.38, 0.055));
const camG = () =>
  geo('cam', () =>
    weld([
      [RB(0.3, 0.2, 0.2, 0.03), '#2b2f4a'],
      [c(0.075, 0.08, 0.14, 10), '#6a7a9a', [0, 0, 0.16], [H2, 0, 0]],
      [s(0.03, 6, 5), '#ff3a3a', [0.1, 0.1, 0.11]],
    ]),
  );
const broomG = () =>
  geo('broom', () =>
    weld([
      [c(0.02, 0.02, 1.5, 5), '#8a6a3a', [0, 0.75, 0]],
      [k(0.14, 0.4, 8), '#d8b050', [0, 0.18, 0], [Math.PI, 0, 0]],
    ]),
  );
const live = (() => {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 80;
  const g = cv.getContext('2d');
  g.fillStyle = '#120d14e0';
  g.beginPath();
  g.roundRect(4, 4, 248, 72, 18);
  g.fill();
  g.strokeStyle = '#ff4a5a';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#ff4a5a';
  g.beginPath();
  g.arc(36, 40, 13, 0, TAU);
  g.fill();
  g.font = '700 30px Grenze, Georgia, serif';
  g.fillStyle = '#f6ecd8';
  g.textAlign = 'left';
  g.fillText('LIVE', 62, 52);
  g.font = '600 22px Grenze, Georgia, serif';
  g.fillStyle = '#bfb3a0';
  g.fillText('0 watching', 130, 50);
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false });
})();
const qM = (() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d'),
    r = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  r.addColorStop(0, 'rgba(255,224,130,.55)');
  r.addColorStop(1, 'rgba(255,224,130,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  g.font = '700 78px Grenze, Georgia, serif';
  g.textAlign = 'center';
  g.fillStyle = '#ffe08a';
  g.strokeStyle = '#2b2233';
  g.lineWidth = 8;
  g.strokeText('?', 64, 92);
  g.fillText('?', 64, 92);
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false, opacity: 0.6 });
})();
const glintM = (() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff6c8';
  g.beginPath();
  g.moveTo(32, 2);
  g.lineTo(38, 26);
  g.lineTo(62, 32);
  g.lineTo(38, 38);
  g.lineTo(32, 62);
  g.lineTo(26, 38);
  g.lineTo(2, 32);
  g.lineTo(26, 26);
  g.fill();
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({
    map: x,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
})();
// compile the extra material kinds once, below the ground, before the first hamlet is built
{
  const w = new THREE.Group();
  w.position.y = -80;
  for (const m of [...flameM, winM, glintM, qM, live]) {
    const o = m.isSpriteMaterial ? new THREE.Sprite(m) : new THREE.Mesh(flameG(), m);
    o.frustumCulled = false;
    o.scale.setScalar(1e-4);
    w.add(o);
  }
  scene.add(w);
  setTimeout(() => w.removeFromParent(), 5000);
}
/* ── people ── */
function villager(sp) {
  const root = new THREE.Group(),
    P1 = [
      [c(0.25, 0.29, 0.72, 10), sp.shirt, [0, 1.0, 0]],
      [s(0.25, 12, 8), sp.shirt, [0, 1.32, 0], [0, 0, 0], [1.15, 0.55, 0.9]],
      [c(0.1, 0.11, 0.12, 8), sp.skin, [0, 1.43, 0]],
      [s(0.235, 14, 12), sp.skin, [0, 1.6, 0]],
      ...[-1, 1].map((d) => [s(0.03, 6, 5), '#2b2233', [d * 0.085, 1.62, 0.215]]),
      [t(0.05, 0.012, Math.PI), '#7a4a3a', [0, 1.52, 0.225], [0, 0, Math.PI]],
    ],
    h = sp.hair;
  if (sp.style === 0) P1.push([s(0.25, 12, 8), h, [0, 1.68, -0.03], [0, 0, 0], [1, 0.62, 1.02]]);
  if (sp.style === 1)
    P1.push(
      [s(0.25, 12, 8), h, [0, 1.68, -0.03], [0, 0, 0], [1, 0.62, 1.02]],
      [s(0.11, 8, 6), h, [0, 1.9, -0.1]],
    );
  if (sp.style === 2)
    P1.push(
      [k(0.25, 0.34, 10), sp.acc, [0, 1.88, 0]],
      [t(0.235, 0.035), sp.acc, [0, 1.7, 0], [H2, 0, 0]],
    );
  if (sp.style === 3)
    P1.push(
      [t(0.235, 0.035), sp.acc, [0, 1.68, 0], [H2, 0, 0]],
      [s(0.24, 12, 8), h, [0, 1.72, -0.05], [0, 0, 0], [1, 0.45, 1]],
    );
  if (sp.style === 4)
    P1.push(
      [s(0.25, 12, 8), h, [0, 1.68, -0.03], [0, 0, 0], [1, 0.62, 1.02]],
      [RB(0.44, 0.55, 0.12, 0.05), h, [0, 1.42, -0.2]],
    );
  if (sp.style === 5)
    P1.push(
      [c(0.34, 0.34, 0.04, 12), '#b9966c', [0, 1.76, 0]],
      [c(0.2, 0.24, 0.2, 10), '#b9966c', [0, 1.85, 0]],
    );
  if (sp.scarf) P1.push([t(0.2, 0.065), sp.acc, [0, 1.42, 0], [H2, 0, 0]]);
  if (sp.apron) P1.push([RB(0.42, 0.55, 0.04, 0.02), '#efe4cc', [0, 0.98, 0.265]]);
  if (sp.pack) P1.push([RB(0.34, 0.46, 0.16, 0.03), sp.acc, [0, 1.05, -0.3]]);
  if (sp.phones)
    P1.push(
      [t(0.26, 0.025, Math.PI), '#2b2233', [0, 1.62, 0], [0, 0, 0]],
      ...[-1, 1].map((d) => [c(0.07, 0.07, 0.06, 8), '#4fe0d2', [d * 0.25, 1.62, 0], [0, 0, H2]]),
    );
  root.body = inked(weld(P1), paint, 0, 0, 0, root, worldInk);
  const limb = (x, y, len, col, r) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    root.add(g);
    inked(
      weld([
        [c(r, r * 1.05, len, 8), col, [0, -len / 2, 0]],
        ...(r < 0.08
          ? [[s(0.075, 8, 6), sp.skin, [0, -len - 0.02, 0]]]
          : [[RB(0.19, 0.1, 0.32, 0.04), '#2b2233', [0, -len - 0.04, 0.05]]]),
      ]),
      paint,
      0,
      0,
      0,
      g,
      worldInk,
    );
    return g;
  };
  root.arm = [limb(-0.34, 1.3, 0.54, sp.shirt, 0.065), limb(0.34, 1.3, 0.54, sp.shirt, 0.065)];
  root.leg = [limb(-0.12, 0.68, 0.62, sp.pants, 0.095), limb(0.12, 0.68, 0.62, sp.pants, 0.095)];
  root.scale.setScalar(sp.sc);
  return root;
}
const spec = () => ({
  skin: pickOne(SKIN),
  shirt: pickOne(SHIRT),
  pants: pickOne(PANTS),
  hair: pickOne(HAIR),
  acc: pickOne(SHIRT),
  style: (Math.random() * 6) | 0,
  scarf: Math.random() < 0.35,
  apron: false,
  pack: false,
  phones: false,
  sc: rnd(0.94, 1.06),
});
function pose(v, dt, mode, T) {
  const r = v.g,
    a = r.arm;
  let la = 0,
    ra = 0,
    lz = 0,
    rz = 0,
    bx = 0;
  if (mode === 'walk') {
    const sw = Math.sin(v.ph) * 0.6;
    la = v.carry ? -2.7 : -sw;
    ra = v.carry ? -2.7 : sw;
    if (v.film) la = ra = -1.35;
    if (v.job === 'sweep') {
      la = ra = -0.6;
    }
  } else if (mode === 'sweep') {
    la = -1.0;
    ra = -1.0;
    bx = 0.12;
  } else if (mode === 'pick' || mode === 'drop') {
    bx = 0.5;
    la = ra = -1.1 + Math.sin(v.t * 5) * 0.1;
  } else if (mode === 'poke') {
    bx = 0.55;
    la = ra = -0.9 + Math.sin(v.t * 7) * 0.25;
  } else if (mode === 'film') {
    la = ra = -1.4;
  } else if (mode === 'talk') {
    la = -0.3;
    ra = Math.sin(v.t * 2.4) * 0.5 - 0.5;
    rz = Math.sin(v.t * 3.1) * 0.4;
    bx = Math.sin(v.t * 5) * 0.04;
  } else if (mode === 'wave') {
    la = -0.1;
    ra = -2.9;
    rz = Math.sin(v.t * 9) * 0.5;
  } else {
    la = Math.sin(v.t * 1.3) * 0.05;
    ra = -Math.sin(v.t * 1.3) * 0.05;
    bx = 0;
  }
  const k = Math.min(1, dt * 10);
  a[0].rotation.x += (la - a[0].rotation.x) * k;
  a[1].rotation.x += (ra - a[1].rotation.x) * k;
  a[0].rotation.z += (lz - a[0].rotation.z) * k;
  a[1].rotation.z += (rz - a[1].rotation.z) * k;
  const lg = mode === 'walk' ? Math.sin(v.ph) * 0.7 : 0;
  r.leg[0].rotation.x += (lg - r.leg[0].rotation.x) * k;
  r.leg[1].rotation.x += (-lg - r.leg[1].rotation.x) * k;
  r.body.rotation.x += (bx - r.body.rotation.x) * k;
  r.position.y =
    (mode === 'walk' ? Math.abs(Math.sin(v.ph)) * 0.05 : Math.sin(v.t * 2.1) * 0.012) -
    (mode === 'poke' || mode === 'pick' || mode === 'drop' ? 0.14 : 0);
  if (v.prop) {
    v.prop.visible = true;
    if (v.job === 'sweep') {
      v.prop.rotation.set(
        -0.35 + (mode === 'sweep' ? Math.sin(v.t * 3.6) * 0.5 : 0),
        0,
        mode === 'sweep' ? Math.sin(v.t * 1.8) * 0.15 : 0.1,
      );
      v.prop.position.set(0.16, 0.05, 0.5);
    } else if (v.job === 'film') {
      v.prop.position.set(0.1, 1.5, 0.4);
      v.prop.rotation.set(0, 0, Math.sin(v.t * 0.7) * 0.05);
    }
  }
}
/* ── a hamlet ── */
const hamlets = [],
  caches = [],
  vill = [],
  bub = [];
let tag = '',
  revealed = false,
  rev = 0,
  mark = null,
  qT = 0,
  glintT = 0;
const solids = [];
const own = (x, z, r, h, nav = true) => {
  const e = solidDisc(x, z, r, h, nav);
  solids.push(e);
  return e;
};
function hamlet(cx, cz, nj, k = 1) {
  const yaw = rnd(TAU),
    g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.rotation.y = yaw;
  scene.add(g);
  const H = { g, cx, cz, yaw, huts: [], anim: [], fire: null, jobs: [] };
  const W = (lx, lz) => ({
      x: cx + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      z: cz - lx * Math.sin(yaw) + lz * Math.cos(yaw),
    }),
    pr = (n, x, z, y = 0, sc = 1, ry = rnd(TAU)) => {
      if (!hasProps) return null;
      const m = inked(baked(n), paint, x, y, z, g, worldInk);
      m.rotation.y = ry;
      m.scale.setScalar(sc);
      return m;
    };
  H.W = W;
  {
    const gm = mesh(groundG(), paint, 0, 0, 0, g);
    gm.castShadow = false;
    gm.scale.set(k, 1, k);
  }
  mow(cx, cz, 7.6 * k);
  const nh = 2 + ((Math.random() * 3) | 0),
    a0 = rnd(TAU),
    gap = (i) => a0 + ((i + 0.5) * TAU) / nh;
  for (let i = 0; i < nh; i++) {
    const a = a0 + (i * TAU) / nh + rnd(-0.2, 0.2),
      r = (5.7 + rnd(0.35)) * k,
      hx = Math.sin(a) * r,
      hz = Math.cos(a) * r,
      hy = Math.atan2(-hx, -hz),
      ty = i % 3,
      hg = new THREE.Group();
    hg.position.set(hx, 0, hz);
    hg.rotation.y = hy;
    g.add(hg);
    inked(hutG(ty), paint, 0, 0, 0, hg, worldInk);
    const dz = ty < 2 ? 1.6 : 1.27;
    inked(frameG(), paint, 0, 0, dz - 0.06, hg, worldInk);
    const dp = new THREE.Group();
    dp.position.set(-0.45, 0.25, dz + 0.04);
    hg.add(dp);
    inked(doorG(), paint, 0, 0, 0, dp, worldInk);
    const wm = winM.clone();
    for (const d of [-1, 1]) {
      const w = new THREE.Mesh(box(0.34, 0.3, 0.06), wm);
      const aa = d * 1.0,
        rr = ty < 2 ? 1.52 : 0;
      w.position.set(ty < 2 ? Math.sin(aa) * rr : d * 0.8, 1.3, ty < 2 ? Math.cos(aa) * rr : 1.17);
      w.rotation.y = ty < 2 ? aa : 0;
      hg.add(w);
    }
    pr(
      pick(['barrel', 'crate', 'keg']),
      hx + Math.sin(hy + 0.9) * 2.6 + 0,
      hz + Math.cos(hy + 0.9) * 2.6,
      0,
      1,
    );
    pr('crate', hx + Math.sin(hy - 1.0) * 2.4, hz + Math.cos(hy - 1.0) * 2.4, 0, 0.9);
    const w = W(hx, hz);
    own(w.x, w.z, ty < 2 ? 1.62 : 1.78, 3.2);
    const D = W(hx + Math.sin(hy) * 2.2, hz + Math.cos(hy) * 2.2);
    H.huts.push({
      hg,
      dp,
      wm,
      door: D,
      x: w.x,
      z: w.z,
      hx,
      hz,
      hy,
      ty,
      opened: false,
      smoke: rnd(2),
    });
  }
  // the fire
  const fg = new THREE.Group();
  g.add(fg);
  inked(fireG(), paint, 0, 0, 0, fg, worldInk);
  const fl = flameM.map((m, i) => {
    const f = new THREE.Mesh(flameG(), m);
    f.position.y = 0.3 + i * 0.05;
    f.scale.setScalar(1 - i * 0.25);
    fg.add(f);
    return f;
  });
  const fw = W(0, 0);
  own(fw.x, fw.z, 0.85, 0.8);
  H.fire = fw;
  H.anim.push((dt, T) => {
    for (let i = 0; i < fl.length; i++) {
      const q = 1 + Math.sin(T * 9 + i * 2) * 0.15 + Math.random() * 0.1;
      fl[i].scale.set((1 - i * 0.25) * q * 0.9, (1 - i * 0.25) * q * 1.2, (1 - i * 0.25) * q * 0.9);
    }
    if (revealed && Math.random() < dt * 3)
      puff(1, fw.x + rnd(-0.2, 0.2), 0.5, fw.z + rnd(-0.2, 0.2), 0xffa040, {
        up: 2.6,
        size: 0.2,
        life: 1,
        spd: 0.3,
      });
  });
  // things between the huts
  const slots = [...Array(nh).keys()].sort(() => Math.random() - 0.5),
    take = () => (slots.length ? gap(slots.pop()) : null);
  {
    const a = take();
    if (a !== null) {
      const x = Math.sin(a) * 6.9 * k,
        z = Math.cos(a) * 6.9 * k;
      inked(wellG(), paint, x, 0, z, g, worldInk);
      const w = W(x, z);
      own(w.x, w.z, 0.95, 1.4);
      H.well = w;
    }
  }
  {
    const a = take();
    if (a !== null) {
      const x = Math.sin(a) * 6.9 * k,
        z = Math.cos(a) * 6.9 * k,
        cg = new THREE.Group();
      cg.position.set(x, 0, z);
      cg.rotation.y = a + H2;
      g.add(cg);
      inked(cartG(), paint, 0, 0, 0, cg, worldInk);
      for (const d of [-1, 1]) {
        const wh = inked(wheelG(), paint, 0, 0.44, d * 0.6, cg, worldInk);
      }
      if (hasProps) {
        for (const [q, y] of [
          [0.4, 0.75],
          [-0.3, 0.75],
        ]) {
          const m = inked(baked('crate'), paint, q, y, 0, cg, worldInk);
          m.rotation.y = rnd(1);
        }
      }
      const w = W(x, z);
      own(w.x, w.z, 1.15, 1.2);
    }
  }
  {
    const a = take();
    if (a !== null) {
      const x = Math.sin(a) * 6.9 * k,
        z = Math.cos(a) * 6.9 * k,
        sg = new THREE.Group();
      sg.position.set(x, 0, z);
      sg.rotation.y = a + Math.PI;
      g.add(sg);
      inked(stallG(), paint, 0, 0, 0, sg, worldInk);
      if (hasProps) {
        for (let i = 0; i < 3; i++) {
          const m = inked(
            baked(pickOne(['pumpkin', 'pumpkin', 'crate'])),
            paint,
            -0.7 + i * 0.7,
            0.96,
            0,
            sg,
            worldInk,
          );
          m.scale.setScalar(0.6);
        }
      }
      for (const d of [-1, 1]) {
        const w = W(x + Math.cos(a) * d * 0.8, z - Math.sin(a) * d * 0.8);
        own(w.x, w.z, 0.8, 1.2);
      }
      H.stall = true;
    }
  }
  {
    const a = a0 + rnd(TAU),
      x = Math.sin(a) * 8.3,
      z = Math.cos(a) * 8.3,
      lg = new THREE.Group();
    lg.position.set(x, 0, z);
    lg.rotation.y = a + H2;
    g.add(lg);
    for (const d of [-1, 1]) inked(poleG(), paint, d * 1.7, 0, 0, lg, worldInk);
    inked(lineG(), paint, 0, 1.98, 0, lg, worldInk);
    const cl = [0, 1, 2].map((i) => {
      const p = new THREE.Group();
      p.position.set(-1 + i * 1, 1.97, 0);
      lg.add(p);
      const m = new THREE.Mesh(
        clothG(),
        toon(0xffffff, { vertexColors: false, color: pickOne(SHIRT) }),
      );
      m.castShadow = true;
      p.add(m);
      return p;
    });
    H.anim.push((dt, T) =>
      cl.forEach((p, i) => (p.rotation.z = Math.sin(T * 1.6 + i * 1.7 + x) * 0.12 + 0.04)),
    );
  }
  // a lantern post and a sign at the way in
  {
    const a = gap(0) + 0.0,
      x = Math.sin(a) * 8.4,
      z = Math.cos(a) * 8.4;
    pr('sign', x, z, 0, 1.1, a + Math.PI);
    pr('post', Math.sin(a + 0.12) * 8.4, Math.cos(a + 0.12) * 8.4, 0, 0.9);
    for (let i = 0; i < 3; i++)
      pr(
        'fence',
        Math.sin(a - 0.2 - i * 0.12) * 8.6,
        Math.cos(a - 0.2 - i * 0.12) * 8.6,
        0,
        1,
        a + H2,
      );
  }
  // the livestream corner: a ring light on a stand, pointed at nobody
  {
    const a = gap(nh - 1) - 0.25,
      x = Math.sin(a) * 3.35,
      z = Math.cos(a) * 3.35,
      st = new THREE.Group();
    st.position.set(x, 0, z);
    st.rotation.y = a + Math.PI;
    g.add(st);
    inked(tripodG(), paint, 0, 0, 0, st, worldInk);
    const rl = new THREE.Mesh(ringLG(), ringM);
    rl.position.set(0, 1.95, 0.06);
    st.add(rl);
    const lv = new THREE.Sprite(live);
    lv.scale.set(1.5, 0.47, 1);
    lv.position.set(0, 2.75, 0);
    st.add(lv);
    const w = W(x, z);
    own(w.x, w.z, 0.3, 2);
    H.stand = w;
    H.standYaw = a + Math.PI + yaw;
    H.anim.push((dt, T) => {
      ringM.emissiveIntensity = 1.5 + Math.sin(T * 3) * 0.25;
      lv.visible = revealed;
    });
    H.streamAt = W(Math.sin(a) * 2.2, Math.cos(a) * 2.2);
    H.streamFace = yawTo(H.streamAt, w);
  }
  H.jobs = nj;
  return H;
}
const pick = (a) => a[(Math.random() * a.length) | 0],
  deco = [];
let hasProps = true;
try {
  baked('crate');
} catch {
  hasProps = false;
}
const pile = (x, z) => {
  if (!hasProps) return;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  deco.push(g);
  inked(baked('crate'), paint, 0, 0, 0, g, worldInk).rotation.y = rnd(TAU);
  inked(baked('crate'), paint, 0.55, 0, 0.2, g, worldInk).rotation.y = rnd(TAU);
  inked(baked('barrel'), paint, 0.1, 0, -0.6, g, worldInk);
};
function plan(v, H) {
  const W = H.W,
    F = H.fire,
    hut = H.huts[v.hi % H.huts.length];
  const around = (a, r) => ({ x: F.x + Math.sin(a) * r, z: F.z + Math.cos(a) * r }),
    door = hut.door;
  switch (v.job) {
    case 'sweep': {
      const a = Math.atan2(door.x - F.x, door.z - F.z),
        p = [-1.3, 0, 1.3].map((d) => ({
          x: door.x + Math.cos(a) * d,
          z: door.z - Math.sin(a) * d,
        }));
      return [
        ...p.map((q) => ({ p: q, w: rnd(2.4, 3.6), a: 'sweep' })),
        { p: p[1], w: 1.2, a: 'idle' },
      ];
    }
    case 'carry': {
      const a = rnd(TAU),
        b = a + rnd(2.3, 3.6),
        m1 = around((a + b) / 2, 3.3),
        m2 = around((a + b) / 2 + Math.PI, 3.3);
      {
        const A = around(a, 3.9),
          B = around(b, 3.9);
        pile(A.x, A.z);
        pile(B.x, B.z);
      }
      return [
        { p: around(a, 3.2), w: 1.1, a: 'pick', carry: 1 },
        { p: m1, w: 0, a: 'idle' },
        { p: around(b, 3.2), w: 1.1, a: 'drop', carry: 0 },
        { p: m2, w: 0, a: 'idle' },
      ];
    }
    case 'fire': {
      const a = rnd(TAU);
      return [
        { p: around(a, 1.7), w: rnd(5, 8), a: 'idle', face: F },
        { p: around(a, 1.7), w: 2.2, a: 'poke', face: F },
        { p: around(a + 0.9, 1.8), w: rnd(4, 7), a: 'idle', face: F },
        { p: around(a + 0.9, 1.8), w: 2.2, a: 'poke', face: F },
      ];
    }
    case 'stream':
      return [
        { p: H.streamAt, w: rnd(6, 10), a: 'talk', face: H.stand },
        { p: H.streamAt, w: 2.2, a: 'wave', face: H.stand },
      ];
    case 'film': {
      const s0 = H.streamAt;
      return [0, 1, 2, 3].map((i) => ({
        p: { x: s0.x + Math.sin(i * 1.6 + 1) * 2.2, z: s0.z + Math.cos(i * 1.6 + 1) * 2.2 },
        w: rnd(3.5, 5),
        a: 'film',
        face: s0,
      }));
    }
  }
  return [{ p: around(rnd(TAU), 3), w: 3, a: 'idle' }];
}
function person(H, job, hi) {
  const sp = spec();
  if (job === 'sweep') {
    sp.apron = true;
  }
  if (job === 'carry') {
    sp.pack = Math.random() < 0.6;
  }
  if (job === 'stream') {
    sp.phones = true;
    sp.style = Math.random() < 0.5 ? 3 : 0;
  }
  if (job === 'film') {
    sp.style = 2;
  }
  const g = villager(sp);
  g.visible = false;
  scene.add(g);
  const v = {
    g,
    sp,
    H,
    job,
    hi,
    st: 'hid',
    t: rnd(9),
    ph: rnd(6),
    x: 0,
    z: 0,
    yaw: 0,
    wi: 0,
    w: 0,
    mode: 'idle',
    emerge: 0,
    carry: false,
    film: false,
    talk: 0,
    prop: null,
    plan: null,
  };
  if (job === 'sweep') {
    v.prop = new THREE.Group();
    inked(broomG(), paint, 0, 0, 0, v.prop, worldInk);
    v.prop.position.set(0.16, 0.05, 0.5);
    g.add(v.prop);
  }
  if (job === 'film') {
    v.film = true;
    v.prop = new THREE.Group();
    inked(camG(), paint, 0, 0, 0, v.prop, worldInk);
    v.prop.position.set(0.1, 1.5, 0.4);
    g.add(v.prop);
  }
  if (job === 'carry') {
    v.box = inked(baked('crate'), paint, 0, 2.1, 0, g, worldInk);
    v.box.visible = false;
    v.box.scale.setScalar(0.8);
    v.crate = v.box;
  }
  const hut = H.huts[hi % H.huts.length];
  v.x = hut.door.x;
  v.z = hut.door.z;
  v.yaw = hut.hy + H.yaw;
  g.position.set(v.x, 0, v.z);
  g.rotation.y = v.yaw;
  v.plan = plan(v, H);
  v.emerge = -1;
  return v;
}
/* ── building a chamber's village, and its finds ── */
// Hamlets and villagers belong to their own region, the Abandoned Village (not built yet): the run's chambers have none,
// so the fights stay clean. The finds (crates, chests, glints with materials) still turn up everywhere.
const VILLAGE_REGIONS = new Set();
const villageHere = () => VILLAGE_REGIONS.has(G.region);
function build() {
  teardown();
  if (G.boss) return;
  const town = villageHere();
  const R = G.round,
    avoid = () => [
      { x: P.pos.x, z: P.pos.z, r: 13 },
      ...gates.map((g) => ({ x: g.x, z: g.z, r: 11 })),
      ...hamlets.map((h) => ({ x: h.cx, z: h.cz, r: 19 })),
    ];
  const AL =
    room()
      ?.alcoves.slice()
      .sort((a, b) => b.r - a.r)
      .filter((a) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 9) || null; // in a chamber of blocks a hamlet only ever stands in an alcove, made compact to fit
  if (!town);
  else if (AL) {
    for (const a of AL.slice(0, Math.random() < 0.4 ? 2 : 1))
      if (a.r >= 4)
        hamlets.push(
          hamlet(
            a.x,
            a.z,
            hamlets.length
              ? ['sweep', 'carry', 'stream', 'fire']
              : ['fire', 'sweep', 'carry', 'stream', 'film'],
            a.r >= 6 ? 0.72 : 0.52,
          ),
        );
  } else {
    const want = Math.random() < 0.55 ? 2 : 1;
    for (let i = 0; i < want; i++) {
      let q = null;
      for (const cl of [7.6, 6.2, 5])
        if (!q)
          q = findSpot({
            rmin: 6,
            rmax: 38,
            from: home,
            clear: cl,
            deep: cl + 1.4,
            avoid: avoid(),
          });
      if (!q) break;
      const nj = i
        ? ['sweep', 'carry', 'stream', 'fire']
        : ['fire', 'sweep', 'carry', 'stream', 'film'];
      hamlets.push(hamlet(q.x, q.z, nj));
    }
  }
  // villagers: three to six, split over the hamlets
  const total = hamlets.length > 1 ? 4 + (Math.random() < 0.5) : 3 + ((Math.random() * 3) | 0);
  let left = total;
  hamlets.forEach((H, i) => {
    const n = i === hamlets.length - 1 ? left : Math.min(left - 1, Math.ceil(total * 0.6));
    left -= n;
    const jobs = [...H.jobs];
    if (n >= 4 && !jobs.includes('film')) jobs.push('film');
    for (let j = 0; j < n; j++) vill.push(person(H, jobs[j % jobs.length], j));
  });
  // finds: crates and chests with materials, and a few glints, spread away from the paths and the huts
  const av = () => [...avoid(), ...caches.map((q) => ({ x: q.x, z: q.z, r: 8 }))],
    kinds = ['chest', 'glint', 'crate', 'glint', 'crate', 'glint'].slice(
      0,
      3 + (R >= 4 ? 1 : 0) + (Math.random() < 0.5 ? 1 : 0),
    );
  // the top of every climb (rooms.js perches) holds a find first: the tallest climbs a chest, the rest a crate or a glint,
  // richer than one on the floor (rewardFor) and opened only from up there
  for (const p of room()?.perches || [])
    addFind(p.y >= 2.4 ? 'chest' : Math.random() < 0.5 ? 'crate' : 'glint', p, p.y, true);
  for (const ty of kinds) {
    const q = findSpot({ rmin: 5, rmax: 38, from: home, clear: 1.6, deep: 2.6, avoid: av() });
    if (q) addFind(ty, q, 0, false);
  }
  raster();
}
// a find, hidden until the chamber is cleared; y is the top of the block it stands on, high a climb's top
function addFind(ty, q, y, high) {
  const o = new THREE.Group();
  o.position.set(q.x, y, q.z);
  o.visible = false;
  scene.add(o);
  if (ty === 'glint') {
    const sp = new THREE.Sprite(glintM);
    sp.scale.setScalar(0.7);
    sp.position.y = 0.55;
    o.add(sp);
    o.sp = sp;
  } else if (hasProps) {
    const own = ty === 'chest' && hasChests,
      m = own
        ? buildChest(0, paint, worldInk).g
        : inked(
            baked(ty === 'chest' ? 'chest' : pickOne(['crate', 'barrel', 'keg'])),
            paint,
            0,
            0,
            0,
            o,
            worldInk,
          );
    if (own) o.add(m);
    m.rotation.y = rnd(TAU);
    m.scale.setScalar(own ? 0.9 : ty === 'chest' ? 1.25 : 1.05);
    o.m = m;
  }
  caches.push({ o, ty, x: q.x, z: q.z, y, high, t: rnd(9), done: false });
  if (!y) mow(q.x, q.z, 1.4);
}
function teardown() {
  for (const H of hamlets) H.g.removeFromParent();
  hamlets.length = 0;
  for (const v of vill) v.g.removeFromParent();
  vill.length = 0;
  for (const e of solids) dropSolid(e);
  solids.length = 0;
  for (const q of caches) q.o.removeFromParent();
  caches.length = 0;
  for (const d of deco) d.removeFromParent();
  deco.length = 0;
  for (const b of bub) b.d.classList.remove('on');
  revealed = false;
  rev = 0;
  if (mark) mark.visible = false;
}
resetHooks.push(() => {
  teardown();
  tag = '';
});
/* ── what happens once the chamber is cleared ── */
function reveal() {
  revealed = true;
  vill.forEach((v, i) => (v.emerge = 1.2 + i * 1.1 + rnd(0.5)));
  for (const q of caches) {
    q.o.visible = true;
    puff(14, q.x, 0.4 + q.y, q.z, 0xffe08a, { spd: 1.6, up: 2.5, size: 0.35, life: 0.8 });
  }
  for (const H of hamlets) for (const h of H.huts) h.opened = false;
}
const hl = (H, h, on) => {
  h.opened = true;
  h.dp.rotation.y = on ? -1.75 : 0;
  h.wm.emissiveIntensity = on ? 1.5 : 0;
};
// a bubble over a head, one line, a few seconds
for (let i = 0; i < 3; i++) {
  const d = document.createElement('div');
  d.className = 'vbub';
  $('hud').append(d);
  bub.push({ d, v: null, t: 0 });
}
function say(v, txt, col) {
  const b = bub.find((q) => !q.v) || bub.reduce((a, q) => (q.t > a.t ? q : a));
  b.v = v;
  b.t = 0;
  b.d.textContent = txt;
  b.d.style.setProperty('--c', col || '#e8d5a8');
  b.d.classList.add('on');
  v.talk = 3.4;
  sfx.click();
}
const pv = V();
// a find is reached from its own height: on a climb's top (y up to 3.4 m) you must be up there, not under it
const level = (q) => Math.abs(P.pos.y - (q.y || 0)) < 0.7;
// a climb's find pays for the climb: half as much again of everything, and a Patch Shard more often than not
function rewardFor(ty, high) {
  const o = rollFor(ty);
  if (!high) return o;
  for (const e of o) e[1] += Math.ceil(e[1] / 2);
  if (!o.some((e) => e[0] === 'shard') && Math.random() < 0.6) o.push(['shard', 1]);
  return o;
}
function rollFor(ty) {
  const R = G.round,
    r = Math.random(),
    o = [];
  if (ty === 'crate') {
    o.push(['scrap', 3 + Math.floor(rnd(4) + R * 0.25)]);
    if (r < 0.2) o.push(['shard', 1]);
  } else if (ty === 'chest') {
    o.push(['shard', 1 + Math.floor(rnd(2)) + (R > 9)]);
    o.push(['scrap', 2 + Math.floor(rnd(3))]);
    if (r < (R >= 5 ? 0.35 : 0.1)) o.push(['ore', 1]);
  } else {
    o.push(['scrap', 2 + Math.floor(rnd(2))]);
    if (r < 0.22) o.push(['shard', 1]);
    else if (r > 0.97 && R >= 5) o.push(['ore', 1]);
  }
  return o;
}
function open_(q) {
  if (q.done) return;
  q.done = true;
  const rw = rewardFor(q.ty, q.high),
    cl = new THREE.Color(MAT[rw[rw.length - 1][0]].c).getHex();
  if (q.ty === 'glint') {
    q.o.removeFromParent();
  } else {
    q.o.removeFromParent();
    shatter(
      q.x,
      0.2 + q.y,
      q.z,
      q.ty === 'chest' ? '#c9a04a' : '#c98a3a',
      q.ty === 'chest' ? 12 : 8,
      0.35,
      null,
      4,
      0.6,
    );
  }
  puff(26, q.x, 0.7 + q.y, q.z, cl, { spd: 3, up: 5, size: 0.55, life: 0.9 });
  ringFx(q.x, q.z, 2, cl, 0.6);
  sfx.chest();
  rw.forEach(([m, n], i) => {
    PR.addMat(m, n);
    num(q.x, 1.4 + q.y + i * 0.55, q.z, `+${n} ${MAT[m].n}`, MAT[m].c, 26);
  });
  toast(
    'Found ' + rw.map(([m, n]) => `${n} ${MAT[m].n}`).join(', '),
    rw.map(([m]) => MAT[m].say).join('. '),
  );
  if (!window.__manual && shardRun !== (PR.save.runs || 0) && Math.random() < 0.03 && PR.addShard())
    shardRun = PR.save.runs || 0;
} // about 3% of caches hold a Refill Shard, at most one a run
let shardRun = -1;
const nearest = (list, r, f = () => true) => {
  let b = null,
    d = r;
  for (const q of list) {
    if (!f(q)) continue;
    const e = dist(q, P.pos);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  return b;
};
const vOK = (v) => v.st === 'out' && G.between,
  cacheOK = (q) => !q.done && q.o.visible && q.ty !== 'glint' && level(q);
export const near = () =>
  !!nearest(vill, 2.3, vOK) || !!nearest(caches, 1.9, cacheOK) || nearGate();
export function interact() {
  if (G.mode !== 'play' || G.busy || P.st === 'dead') return false;
  const q = nearest(caches, 1.9, cacheOK);
  if (q) {
    if (q.ty !== 'chest') open_(q); // a chest is opened by holding (stepVillage), the press only claims the button
    return true;
  }
  if (nearGate()) return true;
  const v = nearest(vill, 2.3, vOK);
  if (v) {
    say(v, line(), v.sp.shirt);
    return true;
  }
  return false;
}
export function stepVillage(dt) {
  const T = G.t;
  if (tag !== gen + ':' + G.round && G.round > 0 && !G.busy) {
    tag = gen + ':' + G.round;
    build();
  }
  if (!revealed && paths.length) reveal();
  for (const H of hamlets) for (const f of H.anim) f(dt, T);
  if (revealed)
    for (const H of hamlets) {
      for (const h of H.huts) {
        if (h.opened && Math.random() < dt * 0.9)
          puff(
            1,
            h.x + Math.sin(h.hy + H.yaw) * -0.3,
            3.3,
            h.z + Math.cos(h.hy + H.yaw) * -0.3,
            0xb8b0a8,
            { up: 1.1, size: 0.9, life: 2.4, spd: 0.12 },
          );
      }
    }
  for (const v of vill) {
    v.t += dt;
    if (v.st === 'hid') {
      if (!revealed) continue;
      v.emerge -= dt;
      if (v.emerge <= 0) {
        v.st = 'out';
        v.g.visible = true;
        const h = v.H.huts[v.hi % v.H.huts.length];
        if (!h.opened) {
          hl(v.H, h, true);
          sfx.slide?.();
        }
        puff(8, v.x, 0.8, v.z, 0xd8c8a0, { spd: 1.5, up: 1.5, size: 0.5, life: 0.6 });
        v.w = 0;
        v.wi = 0;
      }
      continue;
    }
    const p = v.plan[v.wi % v.plan.length];
    let mode = 'idle',
      face = p.face;
    if (v.talk > 0) {
      v.talk -= dt;
      mode = 'talk';
      face = P.pos;
      const tgt = Math.atan2(P.pos.x - v.x, P.pos.z - v.z);
      v.yaw += angd(v.yaw, tgt) * Math.min(1, dt * 6);
    } else {
      const dx = p.p.x - v.x,
        dz = p.p.z - v.z,
        d = Math.hypot(dx, dz);
      if (d > 0.14) {
        const sp = v.carry ? 1.0 : 1.35,
          st = Math.min(d, sp * dt);
        v.x += (dx / d) * st;
        v.z += (dz / d) * st;
        v.ph += dt * sp * 5.6;
        mode = 'walk';
        v.yaw += angd(v.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 7);
      } else {
        mode = p.a;
        v.w += dt;
        if (p.face) {
          const f = p.face,
            tgt = Math.atan2(f.x - v.x, f.z - v.z);
          v.yaw += angd(v.yaw, tgt) * Math.min(1, dt * 4);
        }
        if (p.a === 'sweep' && Math.random() < dt * 2)
          puff(1, v.x + Math.sin(v.yaw) * 0.9, 0.1, v.z + Math.cos(v.yaw) * 0.9, 0xc8b890, {
            up: 0.5,
            size: 0.3,
            life: 0.6,
            spd: 0.5,
          });
        if (p.a === 'poke' && Math.random() < dt * 5)
          puff(1, v.H.fire.x, 0.7, v.H.fire.z, 0xffc060, {
            up: 3,
            size: 0.22,
            life: 0.8,
            spd: 0.5,
          });
        if (v.w >= p.w) {
          v.w = 0;
          if (p.carry !== undefined) {
            v.carry = !!p.carry;
          }
          v.wi++;
          if (v.job === 'carry' && v.box) v.box.visible = v.carry;
        }
      }
    }
    v.g.position.x = v.x;
    v.g.position.z = v.z;
    v.g.rotation.y = v.yaw;
    pose(v, dt, mode === 'film' ? 'film' : mode, T);
    if (v.box) v.box.visible = v.carry;
  }
  // bubbles follow their speaker
  for (const b of bub) {
    if (!b.v) continue;
    b.t += dt;
    const v = b.v;
    pv.set(v.x, 2.35, v.z).project(cam);
    b.d.style.transform = `translate(${(pv.x * 0.5 + 0.5) * innerWidth}px,${(-pv.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
    b.d.style.opacity = clamp((3.4 - b.t) * 2, 0, 1) * (pv.z < 1 ? 1 : 0);
    if (b.t > 3.4) {
      b.v = null;
      b.d.classList.remove('on');
    }
  }
  // glints are picked up by walking over them; the rest wait for a press
  glintT -= dt;
  for (const q of caches) {
    if (q.done || !q.o.visible) continue;
    q.t += dt;
    if (q.ty === 'glint') {
      q.o.sp.scale.setScalar(0.6 + Math.sin(q.t * 3) * 0.15);
      q.o.sp.position.y = 0.55 + Math.sin(q.t * 2) * 0.08;
      if (glintT <= 0 && Math.random() < dt * 2)
        puff(1, q.x + rnd(-0.3, 0.3), 0.5 + q.y + rnd(0.4), q.z + rnd(-0.3, 0.3), 0xfff0a0, {
          up: 0.6,
          size: 0.18,
          life: 0.8,
          spd: 0.1,
        });
      if (P.st !== 'dead' && G.between && dist(q, P.pos) < 1.15 && level(q)) open_(q);
    } else if (Math.random() < dt * 0.9)
      puff(1, q.x + rnd(-0.4, 0.4), 0.9 + q.y + rnd(0.5), q.z + rnd(-0.4, 0.4), 0xfff0a0, {
        up: 0.5,
        size: 0.16,
        life: 0.9,
        spd: 0.1,
      });
  }
  // a visitor found off the path wears a faint ?
  {
    const cu = npc.cur;
    if (!mark) {
      mark = new THREE.Sprite(qM);
      mark.scale.setScalar(1.5);
      scene.add(mark);
      mark.visible = false;
    }
    const show = cu && cu.far && !cu.met;
    mark.visible = !!show;
    if (show) {
      qT -= dt;
      mark.position.set(cu.x, 3.1 + Math.sin(G.t * 2.4) * 0.15, cu.z);
      qM.opacity = 0.45 + 0.15 * Math.sin(G.t * 3);
      if (qT <= 0) {
        qT = 2.6;
        ringFx(cu.x, cu.z, 1.5, 0xffd76a, 1.1, 0.5);
      }
    }
  }
  let c = null;
  if (!askedNow() && P.st !== 'dead' && !G.busy) {
    const v = nearest(vill, 2.3, vOK);
    c = nearest(caches, 1.9, cacheOK);
    if (c?.ty === 'chest') pickLock(c, dt);
    else if (c) ask('c', `${glyph('talk')} <span>Open</span>`);
    else if (v) ask('v', `${glyph('talk')} <span>Talk</span>`);
  }
  if (lock.q && lock.q !== c) {
    lock.q.o.rotation.set(0, 0, 0);
    lock.q = null;
    lock.t = 0;
  }
}
// a chest's lock is broken by holding the talk button (A, or T) for LOCK seconds: the bar under the prompt fills, the chest
// rattles and sparks, and letting go drains it again, as at a gate
const LOCK = 1,
  lock = { q: null, t: 0, clink: 0 };
function pickLock(q, dt) {
  if (lock.q !== q) Object.assign(lock, { q, t: 0, clink: 0 });
  if (holding()) {
    lock.t += dt;
    if ((lock.clink -= dt) <= 0) {
      lock.clink = 0.22;
      tone(0.12, 900 + lock.t * 700, 1300 + lock.t * 900, 0.05, 'square');
      sparks(3, q.x, 0.55 + q.y, q.z, 0xffe08a, { spd: 3 });
    }
    const k = 0.05 + 0.08 * (lock.t / LOCK);
    q.o.rotation.set(rnd(-k, k), 0, rnd(-k, k));
  } else {
    lock.t = Math.max(0, lock.t - dt * 3);
    q.o.rotation.set(0, 0, 0);
  }
  ask('c', `${glyph('talk')} <span>Hold to break the lock</span>`, Math.min(1, lock.t / LOCK));
  if (lock.t >= LOCK) {
    q.o.rotation.set(0, 0, 0);
    lock.q = null;
    lock.t = 0;
    open_(q);
  }
}
// about four visits in ten: a visitor with a quest or a story, standing somewhere off the path instead of in the middle
export function exploreFind() {
  if (
    G.boss ||
    P.st === 'dead' ||
    npc.cur ||
    G.npcWave === G.round - 1 ||
    Math.random() > 0.4 + (P.mvisit || 0)
  )
    return;
  const good = ['mo', 'patty', 'gran', 'dex'].filter((i) => i !== G.npcLast && NPCS[i]),
    id =
      Math.random() < 0.75 && good.length
        ? pickOne(good)
        : pickOne(Object.keys(NPCS).filter((i) => i !== G.npcLast));
  const al = room()?.alcoves.filter(
      (a) =>
        Math.hypot(a.x - P.pos.x, a.z - P.pos.z) > 10 &&
        !hamlets.some((h) => Math.hypot(h.cx - a.x, h.cz - a.z) < 4),
    ),
    q = al?.length
      ? ((b) => ({ x: b.x + rnd(-1, 1), z: b.z + rnd(-1, 1) }))(al[(Math.random() * al.length) | 0])
      : findSpot({
          rmin: 8,
          rmax: 38,
          from: home,
          clear: 1.8,
          deep: 3,
          avoid: [
            { x: P.pos.x, z: P.pos.z, r: 12 },
            ...gates.map((g) => ({ x: g.x, z: g.z, r: 9 })),
            ...hamlets.map((h) => ({ x: h.cx, z: h.cz, r: 11 })),
            ...caches.map((c) => ({ x: c.x, z: c.z, r: 5 })),
          ],
        });
  if (q) npc.spawn(id, false, q);
}
export { hamlets, vill, caches };
