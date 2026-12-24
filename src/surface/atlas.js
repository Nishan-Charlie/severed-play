/* The detail atlas, the water tiles and the weathering noise, all made once at start-up.
   atlas.png is a strip of 16x16 greyscale tiles and water.png two 64x64 ones (tools/bake_surfaces.py); each becomes one
   DataArrayTexture with hard pixel edges up close and smooth mipmaps far away. If it fails to load, every kind falls back to a flat mid-grey tile of the same
   shape, so the shaders are the same either way and nothing has to wait. */
import { THREE } from '../core/core.js';
import { TUNE } from './tune.js';
import { SU, SCOPE } from './shared.js';

const FALLBACK = Object.keys(TUNE.kinds),
  url = (f) => new URL('../../assets/surface/' + f, import.meta.url).href; // works from the game and from tools/surface-lab.html
const meta = await fetch(url('atlas.json'))
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
export const NAMES = meta?.layers || FALLBACK;
export const KIND = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const T = meta?.tile || 16;

// a vertical strip of n greyscale tiles of side t, as bytes (red channel only)
async function pixels(file, t, n) {
  if (!meta) return null;
  try {
    const img = new Image();
    img.src = url(file);
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const rgba = g.getImageData(0, 0, c.width, c.height).data,
      out = new Uint8Array(t * t * n);
    if (c.width !== t || c.height < t * n) return null;
    for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4];
    return out;
  } catch {
    return null;
  }
}
function strip(data, t, n) {
  const a = new THREE.DataArrayTexture(data, t, t, n);
  a.format = THREE.RedFormat;
  a.wrapS = a.wrapT = THREE.RepeatWrapping;
  a.magFilter = THREE.NearestFilter;
  a.minFilter = THREE.NearestMipmapLinearFilter;
  a.generateMipmaps = true;
  a.needsUpdate = true;
  return a;
}
const WT = meta?.water?.tile || 64;
const [data, wdata] = await Promise.all([
  pixels('atlas.png', T, NAMES.length),
  pixels('water.png', WT, 2),
]);
SU.sAtlas.value = strip(data || new Uint8Array(T * T * NAMES.length).fill(128), T, NAMES.length);
SU.sWater.value = strip(wdata || new Uint8Array(WT * WT * 2).fill(128), WT, 2);

/* 64x64 tiling noise, made in code: r is soft grime (three octaves), g blotches for moss and rust, b fine speckle */
function noise() {
  const N = 64,
    out = new Uint8Array(N * N * 4),
    lattice = (n, seed) => {
      const a = new Float32Array(n * n);
      let s = seed;
      for (let i = 0; i < a.length; i++) {
        s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) | 0;
        a[i] = ((s >>> 8) & 0xffff) / 65535;
      }
      return (x, y) => {
        const fx = (x / N) * n,
          fy = (y / N) * n,
          i = Math.floor(fx),
          j = Math.floor(fy),
          u = fx - i,
          v = fy - j,
          s2 = (t) => t * t * (3 - 2 * t),
          at = (p, q) => a[((p + n) % n) + ((q + n) % n) * n],
          a0 = at(i, j) + (at(i + 1, j) - at(i, j)) * s2(u),
          a1 = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * s2(u);
        return a0 + (a1 - a0) * s2(v);
      };
    },
    o1 = lattice(4, 11),
    o2 = lattice(8, 23),
    o3 = lattice(16, 37),
    b1 = lattice(6, 51),
    sp = lattice(64, 71);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const k = (x + y * N) * 4;
      out[k] = (o1(x, y) * 0.55 + o2(x, y) * 0.3 + o3(x, y) * 0.15) * 255;
      out[k + 1] = (b1(x, y) * 0.7 + o3(x, y) * 0.3) * 255;
      out[k + 2] = sp(x, y) * 255;
      out[k + 3] = 255;
    }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
SU.sNoise.value = noise();

/* copy TUNE into the shared uniforms; call again after changing TUNE (the lab does) */
export function applyTune(areaName = '') {
  const A = TUNE.areas[areaName] || {};
  for (const n of NAMES) SU.sKc.value[KIND[n]] = TUNE.kinds[n] ?? 0;
  for (const k in SCOPE) {
    const s = TUNE.scope[k];
    SCOPE[k].value.set(s.texel / T, 0, s.strength, s.low);
  }
  SU.sArea.value.set(A.age ?? TUNE.age, A.moss ?? TUNE.moss, A.snow ?? 0, TUNE.on);
  const C = TUNE.colours;
  SU.sMoss.value.set(C.moss);
  SU.sRust.value.set(C.rust);
  SU.sMudC.value.set(C.mud);
  SU.sSnowC.value.set(C.snow);
  return A;
}
applyTune();
