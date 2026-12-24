// Loading the Blender-made GLBs (heroes, weapon move sets). tools/optimize_glb.mjs (npm run assets) writes a compressed
// <name>.min.glb beside each export: meshopt-compressed and quantized, about 40% of the size for a hero. It is decoded here
// with three's own meshopt decoder (no extra download beyond its small wasm, inlined). If the .min.glb is missing, the
// raw export loads instead, so a fresh Blender bake still shows up before anyone runs the optimizer.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = {};
/** a GLB by its raw path (assets/heroes/ren.glb): the .min.glb beside it if there is one, else the file itself */
export const loadGLB = (url) =>
  (cache[url] ||= L.loadAsync(url.replace(/\.glb$/, '.min.glb')).catch((e) => {
    console.warn(
      'no optimized copy of',
      url,
      '- loading the raw export (npm run assets)',
      e?.message || e,
    );
    return L.loadAsync(url);
  }));
