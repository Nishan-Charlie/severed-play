// Regions and areas: each region is cut into places that differ in colour, scenery, fog and light.
import { THREE } from '../core/core.js';
import { hash, biomeIndex } from './terrainNoise.js';
import { AR, lastReg, lastArea, AI, REGION } from './stage.js';
import { GC, PC } from './chunks.js';

// Three regions, all of them past their best: a moor of dead heather, a vale of ash and rust, and a shelf of old bone-white stone
const BIOMES = [
  {
    name: 'The Hollow Moor',
    ground: ['#56604a', '#5f6950', '#4b5541'],
    path: '#8b7f69',
    grass: ['#64734c', '#73815a', '#55653f'],
    leaf: ['#3f5a3a', '#4f6b40', '#33492f'],
    fall: 0xbfb38a,
    far: 0x4e5d48,
  },
  {
    name: 'The Ashen Vale',
    ground: ['#5d4b40', '#675446', '#524238'],
    path: '#958271',
    grass: ['#8a6e48', '#977a52', '#755c3c'],
    leaf: ['#8e2a22', '#a53a26', '#6e1f1c'],
    fall: 0xb0302a,
    far: 0x6a4e3c,
  },
  {
    name: 'The Bone Shelf',
    ground: ['#5f6866', '#6b7471', '#545d5b'],
    path: '#a49d8c',
    grass: ['#8d978a', '#7d897e', '#a3ab9c'],
    leaf: ['#3f5552', '#506864', '#334744'],
    fall: 0xd8d2c4,
    far: 0x67716e,
  },
];
/* Areas: each region is cut into three places that differ in colour, scenery, fog and light; one is chosen per chamber, never the same twice running.
   g/p/gr/lf tint ground, trail, grass and leaves as [colour, strength]. tree/grass scale density, tf scales tree families (see FAM), gh is grass height, w scales each kind of square (see PLACES),
   orch adds orchard squares, puddle is rain puddles per 100 m² of open floor (laid where water gathers by world/groundLayout.js), fog is [colour, strength, near, far], hemi/sun are [tint, brightness], lamp scales fire and lantern light, ember is embers per second. */
const AREAS = [
  [
    {
      name: 'Mire of Lanterns',
      tf: { bare: 1.8, umbr: 1.5 },
      g: ['#243a30', 0.5],
      p: ['#4a5a44', 0.3],
      gr: ['#4f7a46', 0.4],
      lf: ['#2a5236', 0.4],
      tree: 0.8,
      grass: 1,
      gh: 1.6,
      w: { camp: 4, glade: 2.2, ruins: 0.6, boulders: 0.5, columns: 0.5 },
      puddle: 0.34,
      fog: ['#3f5c4c', 0.6, 8, 50],
      hemi: ['#a4c0a4', 0.95],
      sun: ['#c8dcb8', 0.88],
      lamp: 1.5,
    },
    {
      name: 'Standing Stones',
      tf: { oak: 1.4, pine: 0.4, bare: 0.3 },
      g: ['#8d9378', 0.3],
      p: ['#b0a888', 0.3],
      gr: ['#a4ad7e', 0.35],
      lf: ['#6f8a58', 0.3],
      tree: 0.3,
      grass: 0.8,
      w: { columns: 5.5, boulders: 2.8, ruins: 0.5, grove: 0.2, camp: 0.4, graves: 1.6 },
      fog: ['#b4bcb0', 0.55, 34, 104],
      hemi: ['#ffffff', 1.1],
      sun: ['#fff0d8', 1.05],
    },
    {
      name: 'Gallows Wood',
      tf: { bare: 3, pine: 1.8, oak: 0.6, umbr: 0.5 },
      g: ['#27301f', 0.4],
      p: ['#5a4c38', 0.3],
      gr: ['#566a3a', 0.3],
      lf: ['#243a1c', 0.5],
      tree: 2.3,
      grass: 0.7,
      w: { grove: 4.5, ruins: 0.5, columns: 0.3, boulders: 0.7, camp: 1.3, graves: 1.5 },
      fog: ['#3a3a2a', 0.45, 14, 60],
      hemi: ['#d0b890', 0.88],
      sun: ['#ecb06c', 0.88],
      lamp: 1.2,
    },
  ],
  [
    {
      name: 'Ember Fields',
      tf: { oak: 1.5, bare: 0.6, fir: 0.5 },
      g: ['#6e3a20', 0.35],
      p: ['#8a5a3a', 0.3],
      gr: ['#c4542a', 0.5],
      lf: ['#b8441e', 0.3],
      tree: 0.5,
      grass: 1,
      w: { farm: 2.2, ruins: 0.6, graves: 0.5, glade: 0.5 },
      fog: ['#80482c', 0.5, 20, 84],
      hemi: ['#ffbc94', 1.02],
      sun: ['#ffa468', 1.02],
      lamp: 1.1,
      ember: 9,
    },
    {
      name: 'Burnt Chapel',
      tf: { bare: 3.5, oak: 0.2, old: 1.5, fir: 0.4, block: 0.3 },
      g: ['#2c2826', 0.5],
      p: ['#5a524c', 0.3],
      gr: ['#4c4642', 0.55],
      lf: ['#241c1a', 0.6],
      tree: 0.8,
      grass: 0.45,
      w: { ruins: 3.4, graves: 2.8, columns: 1.8, farm: 0, grove: 0.5, glade: 0.3 },
      fog: ['#625e5c', 0.55, 16, 66],
      hemi: ['#c4bebc', 0.96],
      sun: ['#d8d0cc', 0.92],
    },
    {
      name: 'Red Orchard',
      tf: { oak: 2, bare: 0.4 },
      g: ['#5a3030', 0.3],
      p: ['#8a5a46', 0.3],
      gr: ['#945a3c', 0.35],
      lf: ['#bc2c2c', 0.5],
      tree: 1.2,
      grass: 1,
      orch: 7,
      w: { ruins: 0.7, farm: 1.5, camp: 1.2, boulders: 0.6 },
      fog: ['#7c4658', 0.5, 20, 78],
      hemi: ['#dca4ac', 0.96],
      sun: ['#ff9872', 0.96],
      lamp: 1.1,
    },
  ],
  [
    {
      name: 'Ossuary Steps',
      tf: { bare: 1.5, old: 1.5 },
      g: ['#8c8c84', 0.35],
      p: ['#a8a290', 0.2],
      gr: ['#a09e92', 0.4],
      lf: ['#4f6360', 0.3],
      tree: 0.4,
      grass: 0.5,
      w: { ruins: 3.6, boulders: 2, graves: 2.2, columns: 1.3, camp: 0.8 },
      fog: ['#8e8e8a', 0.45, 22, 86],
      hemi: ['#e4e4dc', 1.02],
      sun: ['#f4ecdc', 1],
    },
    {
      name: 'Frost Hollow',
      tf: { pine: 2.5, bare: 1.5, old: 0.4 },
      g: ['#a4bccc', 0.5],
      p: ['#c4d4dc', 0.4],
      gr: ['#b4ccdc', 0.5],
      lf: ['#7898a8', 0.5],
      tree: 0.35,
      grass: 0.8,
      w: { boulders: 2, graves: 0.5, ruins: 0.8, camp: 0.8 },
      fog: ['#a8c2dc', 0.6, 14, 62],
      hemi: ['#bcd4f4', 1.1],
      sun: ['#cce2ff', 1.05],
    },
    {
      name: 'Salt Flats',
      tf: { bare: 2, old: 2, pine: 0.3 },
      g: ['#d2cec2', 0.6],
      p: ['#e4e0d2', 0.4],
      gr: ['#d4d6c4', 0.5],
      lf: ['#8aa09c', 0.3],
      tree: 0.15,
      grass: 0.35,
      w: { boulders: 0.6, ruins: 0.7, columns: 0.8, graves: 0.8 },
      fog: ['#ece8dc', 0.5, 40, 100],
      hemi: ['#ffffff', 1.12],
      sun: ['#fff6e4', 1.1],
    },
  ],
];
const NEUTRAL = {
  name: '',
  tree: 1,
  grass: 1,
  gh: 1,
  w: {},
  orch: 0,
  fog: null,
  hemi: ['#ffffff', 1],
  sun: ['#ffffff', 1],
  lamp: 1,
  ember: 0,
  puddle: 0,
};
const EB = BIOMES.map((b) => ({ ...b })),
  CT = new THREE.Color();
const tintList = (a, t) =>
  t ? a.map((c) => '#' + new THREE.Color(c).lerp(CT.set(t[0]), t[1]).getHexString()) : a;
function retint() {
  BIOMES.forEach((b, i) => {
    const e = EB[i],
      a = AR;
    e.ground = tintList(b.ground, a.g);
    e.path = tintList([b.path], a.p)[0];
    e.grass = tintList(b.grass, a.gr);
    e.leaf = tintList(b.leaf, a.lf);
    e.fall = a.lf ? new THREE.Color(b.fall).lerp(CT.set(a.lf[0]), a.lf[1] * 0.6).getHex() : b.fall;
    GC[i] = new THREE.Color(e.ground[0]).getHex(THREE.SRGBColorSpace);
    PC[i] = new THREE.Color(e.path).getHex(THREE.SRGBColorSpace);
  });
}
function pickArea(region, want) {
  if (region < 0) return -1;
  const n = AREAS[region % AREAS.length].length;
  if (want !== undefined && want >= 0) return want % n;
  let k = Math.floor(hash(7, 9, 99) * n);
  if (region === lastReg && k === lastArea) k = (k + 1 + Math.floor(hash(3, 5, 98) * (n - 1))) % n;
  return k;
}
export const areaName = () =>
    AI >= 0 && REGION >= 0
      ? AREAS[REGION % AREAS.length][AI].name
      : BIOMES[Math.max(0, REGION)].name,
  areaIndex = () => AI;
export let place_ = EB[0];
export const setPlace = (p) => {
  const i = biomeIndex(p.x, p.z);
  place_ = {
    ...EB[i],
    name: AI >= 0 && REGION >= 0 ? AREAS[REGION % AREAS.length][AI].name : BIOMES[i].name,
  };
  return place_;
};
export const regionName = (i) => BIOMES[i % BIOMES.length].name,
  REGIONS = () => BIOMES.length;

export { NEUTRAL, EB, pickArea, AREAS, retint, BIOMES, CT };
