/* The uniforms every surface shader reads. One object per value, shared by all materials, so changing one value here
   changes every textured surface at once without touching a material or compiling a shader.
   Imports only core, so world and animation modules can import skin() without a cycle. */
import { THREE } from '../core/core.js';

const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export const SU = {
  sAtlas: { value: null }, // DataArrayTexture: one 16x16 detail tile per kind
  sWater: { value: null }, // DataArrayTexture: 64x64 water tiles, layer 0 clear rain water, 1 murky bog water
  sNoise: { value: null }, // 64x64 tiling noise: r grime, g moss and rust blotches, b fine speckle
  sKc: { value: new Float32Array(32) }, // contrast per kind
  sArea: v4(0.55, 0.25, 0, 1), // x age, y moss, z snow cover, w on (0..1)
  sMem: v4(0, 0, 1 / 80, 0), // x,z centre, 1/size, w on
  sMemT: { value: null }, // ground memory: r dent, g wet, b splashed mud
  sField: { value: null }, // patch map: r water, g mud, b snow drift, a bog
  sTex: { value: 1 / 512 }, // one ground-memory texel in uv
  sLight: { value: new THREE.Vector2(0.5, 0.6) }, // the sun's direction on the ground, for the rims of dents
  sTime: { value: 0 },
  sWind: { value: new THREE.Vector3(0, 1, 0) }, // x,z direction, gust 0..1 (copied from world/air.js each frame)
  sMoss: { value: new THREE.Color() },
  sRust: { value: new THREE.Color() },
  sMudC: { value: new THREE.Color() },
  sSnowC: { value: new THREE.Color() },
};
// per scope: x texels per metre / 16, z strength, w dirt band low on the model (1) or not (0)
export const SCOPE = {
  figure: v4(),
  world: v4(),
  ground: v4(),
};
