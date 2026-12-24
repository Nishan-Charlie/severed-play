/* Ground memory: what the ground under the current chamber remembers, kept on the GPU.
   field  (made once per chamber on the CPU, 160x160 RGBA8): r water, g mud, b snow drift, a bog. Soft edges, read by every
          ground shader and, on the CPU, by at() to decide what a footstep lands in.
   mem    (two half-float targets swapped each frame): r dent, g wet, b splashed mud. One pass a frame both fades the old marks
          (snow refills slowly, mud faster, bare ground fastest; wet ground dries) and draws this frame's stamps.
   ripple (Three.js GPUComputationRenderer): a wave-equation heightfield, live only where the field has water.
   Nothing runs in a chamber with no snow, mud or water. */
import { THREE, renderer } from '../core/core.js';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';
import { TUNE } from './tune.js';
import { SU } from './shared.js';

const MAXS = 24,
  F = TUNE.memory.field;
const field = new Uint8Array(F * F * 4);
const fieldT = new THREE.DataTexture(field, F, F, THREE.RGBAFormat);
fieldT.magFilter = fieldT.minFilter = THREE.LinearFilter;
fieldT.needsUpdate = true;
SU.sField.value = fieldT;

// this frame's stamps: a capsule from (x,z) to (x2,z2) of radius r; d dent, w wet, m mud, p push on water
const SA = [...Array(MAXS)].map(() => new THREE.Vector4()),
  SB = [...Array(MAXS)].map(() => new THREE.Vector4()),
  SC = [...Array(MAXS)].map(() => new THREE.Vector4());
let ns = 0;
const STAMPS = `uniform vec4 sa[${MAXS}],sb[${MAXS}],sc[${MAXS}];uniform int ns;uniform vec4 mem;
float cap(vec2 p,int i,out vec4 b){vec4 a=sa[i];b=sb[i];vec2 ab=sc[i].xy-a.xy;float t=clamp(dot(p-a.xy,ab)/max(dot(ab,ab),1e-5),0.,1.);float d=length(p-a.xy-ab*t)/a.z;return max(0.,1.-d*d);}
`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
  qs = new THREE.Scene(),
  qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false;
qs.add(quad);
const memM = new THREE.ShaderMaterial({
  uniforms: {
    prev: { value: null },
    field: SU.sField,
    dt: { value: 0 },
    wipe: { value: 1 },
    rate: { value: new THREE.Vector4() },
    sa: { value: SA },
    sb: { value: SB },
    sc: { value: SC },
    ns: { value: 0 },
    sArea: SU.sArea,
    mem: SU.sMem,
  },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:
    STAMPS +
    `uniform sampler2D prev,field;uniform float dt,wipe;uniform vec4 rate,sArea;varying vec2 vUv;
void main(){vec4 m=texture2D(prev,vUv)*(1.-wipe);vec4 f=texture2D(field,vUv);
float r=max(f.b,sArea.z)>.3?rate.x:f.g>.3?rate.y:rate.z;
m.r=max(0.,m.r-dt/r);m.g=max(0.,m.g-dt/rate.w);m.b=max(0.,m.b-dt/(rate.y*1.6));
vec2 p=(vUv-.5)/mem.z+mem.xy;vec4 b;
for(int i=0;i<${MAXS};i++){if(i>=ns)break;float k=cap(p,i,b);if(k>0.){m.r=max(m.r,b.x*k);m.g=max(m.g,b.y*k);m.b=max(m.b,b.z*k);}}
gl_FragColor=vec4(m.rgb,1.);}`,
  depthTest: false,
  depthWrite: false,
});
const rt = (n) =>
  new THREE.WebGLRenderTarget(n, n, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });
let A = null,
  B = null,
  res = 0,
  live = false, // this chamber has something that remembers
  wipe = true;

/* ripples, through Three.js's own GPGPU helper */
const ZERO = new THREE.DataTexture(new Uint8Array(4), 1, 1);
ZERO.needsUpdate = true;
export const rippleU = { value: ZERO };
let gpu = null,
  hv = null,
  wres = 0,
  wet = false;
const RIPPLE =
  STAMPS +
  `uniform sampler2D field;uniform float damp,push;
void main(){vec2 uv=gl_FragCoord.xy/resolution.xy,e=1./resolution.xy;vec4 h=texture2D(tH,uv);
float s=texture2D(tH,uv+vec2(e.x,0.)).x+texture2D(tH,uv-vec2(e.x,0.)).x+texture2D(tH,uv+vec2(0.,e.y)).x+texture2D(tH,uv-vec2(0.,e.y)).x;
float n=(s*.5-h.y)*damp;n=mix(n,s*.25*damp,.06);n*=step(.35,texture2D(field,uv).r);
vec2 p=(uv-.5)/mem.z+mem.xy;float rmin=2.5/(resolution.x*mem.z);
for(int i=0;i<${MAXS};i++){if(i>=ns)break;vec4 a=sa[i];vec2 ab=sc[i].xy-a.xy;float t=clamp(dot(p-a.xy,ab)/max(dot(ab,ab),1e-5),0.,1.);
float d=length(p-a.xy-ab*t)/max(a.z,rmin);n-=sb[i].w*push*.25*max(0.,1.-d*d);}
gl_FragColor=vec4(clamp(n,-1.,1.),h.x,0.,1.);}`;
function makeRipple(n) {
  gpu?.dispose();
  gpu = null;
  hv = null;
  rippleU.value = ZERO;
  wres = n;
  if (!n) return;
  gpu = new GPUComputationRenderer(n, n, renderer);
  gpu.setDataType(THREE.HalfFloatType);
  hv = gpu.addVariable('tH', RIPPLE, gpu.createTexture());
  // smooth between texels when the water reads it; the simulation itself samples texel centres, so it is unchanged
  hv.minFilter = hv.magFilter = THREE.LinearFilter;
  gpu.setVariableDependencies(hv, [hv]);
  Object.assign(hv.material.uniforms, {
    field: SU.sField,
    damp: { value: TUNE.water.damp },
    push: { value: TUNE.water.push },
    sa: { value: SA },
    sb: { value: SB },
    sc: { value: SC },
    ns: { value: 0 },
    mem: SU.sMem,
  });
  const err = gpu.init();
  if (err) {
    console.warn('surface: ripples off,', err);
    gpu = hv = null;
    wres = 0;
  }
}

/** set the quality: 'high' | 'medium' | 'low' (lite counts as low) */
export function memQuality(q) {
  const n = TUNE.memory.res[q] ?? TUNE.memory.res.medium;
  if (n !== res) {
    A?.dispose();
    B?.dispose();
    A = rt(n);
    B = rt(n);
    res = n;
    SU.sTex.value = 1 / n;
    wipe = true;
  }
  const w = TUNE.water.res[q] ?? 0;
  if (w !== wres) makeRipple(w);
}

const sm = (e0, e1, v) => {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const CH = { water: 0, mud: 1, snow: 2, bog: 3 };
/**
 * A new chamber: centre the memory on (cx, cz), paint the patch map and forget every old mark.
 * patches: [{ k: 'water'|'mud'|'snow'|'bog', x, z, rx, rz?, ro?, box?, murk? }] in world metres; box: a square cell instead of
 * an ellipse; murk 0..1: how muddy and green a water patch is (bog is always murky)
 */
export function memReset(cx, cz, patches = []) {
  const S = TUNE.memory.size,
    px = S / F;
  SU.sMem.value.set(cx, cz, 1 / S, 0);
  field.fill(0);
  wet = false;
  for (const p of patches) {
    const c = CH[p.k];
    if (c === undefined) continue;
    if (c === 0 || c === 3) wet = true;
    const rx = p.rx,
      rz = p.rz ?? rx,
      ro = p.ro || 0,
      cs = Math.cos(ro),
      sn = Math.sin(ro),
      R = Math.max(rx, rz) + px * 2,
      i0 = Math.max(0, Math.floor((p.x - R - cx) / px + F / 2)),
      i1 = Math.min(F - 1, Math.ceil((p.x + R - cx) / px + F / 2)),
      j0 = Math.max(0, Math.floor((p.z - R - cz) / px + F / 2)),
      j1 = Math.min(F - 1, Math.ceil((p.z + R - cz) / px + F / 2));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5 - F / 2) * px + cx - p.x,
          dz = (j + 0.5 - F / 2) * px + cz - p.z;
        let v;
        if (p.box) v = 1 - sm(-px, px, Math.max(Math.abs(dx) - rx, Math.abs(dz) - rz));
        else {
          const u = (dx * cs + dz * sn) / rx,
            w = (dz * cs - dx * sn) / rz;
          v = 1 - sm(0.7, 1.05, Math.hypot(u, w));
        }
        const k = (i + j * F) * 4 + c;
        field[k] = Math.max(field[k], v * 255);
        // water leaves a muddy rim; bog water is muddy all through
        if (c === 0 || c === 3) {
          const k2 = (i + j * F) * 4 + 1;
          field[k2] = Math.max(field[k2], (c === 3 ? v : v * (1 - v) * 3.2) * 200);
          if (c === 3) field[k - 3] = Math.max(field[k - 3], v * 255);
          else if (p.murk) field[k + 3] = Math.max(field[k + 3], v * p.murk * 255);
        }
      }
  }
  live = patches.length > 0 || SU.sArea.value.z > 0;
  SU.sMem.value.w = live ? 1 : 0;
  fieldT.needsUpdate = true;
  wipe = true;
  ns = 0;
  return { live, wet };
}

/** what the ground holds at a world point: { water, mud, snow, bog } each 0..1 (from the patch map, nearest texel) */
const AT = { water: 0, mud: 0, snow: 0, bog: 0 };
export function at(x, z) {
  const S = TUNE.memory.size,
    v = SU.sMem.value,
    i = Math.floor(((x - v.x) / S + 0.5) * F),
    j = Math.floor(((z - v.y) / S + 0.5) * F);
  if (i < 0 || j < 0 || i >= F || j >= F) {
    AT.water = AT.mud = AT.bog = 0;
    AT.snow = SU.sArea.value.z;
    return AT;
  }
  const k = (i + j * F) * 4;
  AT.water = field[k] / 255;
  AT.mud = field[k + 1] / 255;
  AT.snow = Math.max(field[k + 2] / 255, SU.sArea.value.z);
  AT.bog = field[k + 3] / 255;
  return AT;
}

/** queue one mark for this frame. Returns false when the frame's 24 marks are used up */
export function stamp(x, z, x2, z2, r, d, w, m, push) {
  if (!live || ns >= MAXS) return false;
  SA[ns].set(x, z, r, 0);
  SB[ns].set(d, w, m, push);
  SC[ns].set(x2, z2, 0, 0);
  ns++;
  return true;
}

/** run the passes; call once a frame */
export function memStep(dt) {
  if (!A || (!live && !wipe)) return;
  const was = renderer.getRenderTarget();
  memM.uniforms.prev.value = A.texture;
  memM.uniforms.dt.value = dt;
  memM.uniforms.wipe.value = wipe ? 1 : 0;
  memM.uniforms.ns.value = ns;
  const R = TUNE.memory.refill;
  memM.uniforms.rate.value.set(R.snow, R.mud, R.bare, TUNE.memory.dry);
  quad.material = memM;
  renderer.setRenderTarget(B);
  renderer.render(qs, qc);
  [A, B] = [B, A];
  SU.sMemT.value = A.texture;
  if (gpu && (wet || wipe)) {
    hv.material.uniforms.ns.value = wipe ? 0 : ns;
    hv.material.uniforms.damp.value = wipe ? 0 : TUNE.water.damp;
    gpu.compute();
    rippleU.value = gpu.getCurrentRenderTarget(hv).texture;
  }
  renderer.setRenderTarget(was);
  wipe = false;
  ns = 0;
}
export const memLive = () => live;
/** tests and the lab: read the ground memory at a world point (slow: a GPU readback) -> [dent, wet, mud] */
const H4 = new Uint16Array(4);
export function memRead(x, z) {
  if (!A) return [0, 0, 0];
  const v = SU.sMem.value,
    i = Math.floor(((x - v.x) * v.z + 0.5) * res),
    j = Math.floor(((z - v.y) * v.z + 0.5) * res);
  renderer.readRenderTargetPixels(A, i, j, 1, 1, H4);
  return [0, 1, 2].map((k) => THREE.DataUtils.fromHalfFloat(H4[k]));
}
